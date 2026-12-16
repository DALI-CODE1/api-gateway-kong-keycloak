import express, { Application, NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { User, IUser } from './models/user.js';
import { calculateAge } from './utils/age.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { ApiKey} from './models/apiKey.js';

const app: Application = express();
const port: number = 5000;

app.use(express.json());

const JWT_SECRET = 'my_secret_key_123';


// Standard Local Atlas Docker Connection String
const dbURI: string = "mongodb://localhost:27017/myDatabase?directConnection=true";

mongoose.connect(dbURI)
    .then(() => console.log("Connected to MongoDB Local Atlas in Docker!"))
    .catch((err: Error) => console.error("Failed to connect to MongoDB:", err));


    
// --- ATLAS SEARCH AUTOCOMPLETE ENDPOINT ---
app.get('/api/users/search', async (req: Request, res: Response) => {
    try {
        const searchQuery = req.query.q as string;
        
        if (!searchQuery) {
            return res.status(400).json({ error: "Query parameter 'q' is required" });
        }

        const results = await User.aggregate([
            {
                $search: {
                    index: "user-autocomplete", 
                    autocomplete: {
                        query: searchQuery,
                        path: "name",
                        tokenOrder: "any"
                    }
                }
            },
            {
                $project: {
                    _id: 1,
                    name: 1,
                    role: 1
                }
            }
        ]);

        res.status(200).json(results);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});





// CREATE (POST): Add a new user
app.post('/api/users', async (req: Request, res: Response) => {
  try {
    const { name, role, password, birthDate , email} = req.body;

    if (!(password&&email)) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const newUser = new User({
      name,
      role,
      email,
      password: hashedPassword,
      birthDate
    });

    const savedUser = await newUser.save();
    
    const userResponse = savedUser.toObject();
    delete userResponse.password;

    res.status(201).json(userResponse);
  } catch (err: any) {
    if (err.code === 11000) {
      return res.status(409).json({ error: "Email is already registered" });
    }
    res.status(500).json({ error: err.message });
  }
});

// READ ALL (GET): Fetch all users
app.get('/api/users', async (req: Request, res: Response) => {
    try {
        const users: IUser[] = await User.find({});
        res.status(200).json(users);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});


// READ ONE (GET): Fetch user by ID
app.get('/api/users/:id', async (req: Request<{ id: string }>, res: Response) => {
    try {
        const userId: string = req.params.id;
        const user = await User.findById(userId);
        
        if (!user) return res.status(404).json({ message: "User not found" });
        res.status(200).json(user);
    } catch (err) {
        res.status(500).json({ error: "Invalid ID format or server error" });
    }
});


// UPDATE (PUT): Update user details by ID
app.put('/api/users/:id', async (req: Request<{ id: string }, {}, Partial<IUser>>, res: Response) => {
    try {
        const userId: string = req.params.id;
        const updatedData: Partial<IUser> = req.body;

        const user = await User.findByIdAndUpdate(userId, updatedData, { new: true });

        if (!user) return res.status(404).json({ message: "User not found" });
        res.status(200).json({ message: "User updated successfully!", user });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});


// DELETE (DELETE): Remove user by ID
app.delete('/api/users/:id', async (req: Request<{ id: string }>, res: Response) => {
    try {
        const userId: string = req.params.id;
        const user = await User.findByIdAndDelete(userId);

        if (!user) return res.status(404).json({ message: "User not found" });
        res.status(200).json({ message: "User deleted successfully." });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});


// GET Endpoint to fetch user age by ID
app.get('/api/users/:id/age', async (req: Request, res: Response) => {
  try {
    const userId = req.params.id;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const userAge = calculateAge(user.birthDate);

    // Result:
    res.status(200).json({
      userId: user._id,
      name: user.name,
      birthDate: user.birthDate,
      age: userAge
    });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


// --- BASIC AUTH LOGIN ROUTE ---
app.post('/api/login/basic', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Basic ')) {
      return res.status(401).json({ error: 'Missing Basic Authorization header' });
    }

    // Decode credentials (email:password)
    const base64Credentials = authHeader.split(' ')[1];
    const decoded = Buffer.from(base64Credentials, 'base64').toString('utf-8');
    const [email, plainPassword] = decoded.split(':');

    if (!email || !plainPassword) {
      return res.status(400).json({ error: 'Expected Basic Auth format: email:password' });
    }

    // Find the user strictly by their UNIQUE email
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user || !user.password) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isPasswordValid = await bcrypt.compare(plainPassword, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Issue Access Token
    const accessToken = jwt.sign(
      { userId: user._id, email: user.email, role: user.role }, //claims
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    return res.status(200).json({
      message: 'Login successful',
      token_type: 'Bearer',
      access_token: accessToken
    });

  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});


// Generate a new API Key
app.post('/api/keys', async (req: Request, res: Response) => {
  try {
    const { userId, name } = req.body;

    if (!userId || !name) {
      return res.status(400).json({ error: 'userId and key name are required' });
    }

    const userExists = await User.findById(userId);
    if (!userExists) {
      return res.status(404).json({ error: 'User not found' });
    }

    const rawKey = `ak_live_${crypto.randomBytes(32).toString('hex')}`;

    const newApiKey = new ApiKey({
      key: rawKey,
      name,
      user: userId
    });

    const savedKey = await newApiKey.save();

    return res.status(201).json({
      message: 'API Key generated successfully',
      apiKey: savedKey.key,
      name: savedKey.name,
      createdAt: savedKey.createdAt
    });

  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});


declare global {
  namespace Express {
    interface Request {
      apiKeyUser?: any;
    }
  }
}

const authenticateApiKey = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const apiKeyHeader = req.headers['x-api-key'] as string;

    if (!apiKeyHeader) {
      return res.status(401).json({ error: 'Missing x-api-key header' });
    }

    const apiKeyDoc = await ApiKey.findOne({ key: apiKeyHeader, isActive: true }).populate('user');

    if (!apiKeyDoc) {
      return res.status(401).json({ error: 'Invalid or inactive API Key' });
    }
    
    req.apiKeyUser = apiKeyDoc.user;
    next();

  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};


const execute=(req: Request, res: Response) => {
  res.status(200).json({
    message: 'Access granted via valid API Key!',
    authenticatedUser: req.apiKeyUser
  })};

app.get('/api/v1/data', authenticateApiKey, execute );



function getRolesFromToken(authHeader?: string): string[] {
  if (!authHeader) return [];
  try {
    const token = authHeader.split(' ')[1];
    const payloadBase64 = token.split('.')[1];
    const decodedJson = Buffer.from(payloadBase64, 'base64').toString('utf-8');
    const payload = JSON.parse(decodedJson);
    return payload.realm_access?.roles || [];
  } catch (error) {
    return [];
  }
}



// Public Route
app.get('/api/public', (req, res) => {
  res.json({ message: 'Everyone can see this' });
});

// User Route
app.get('/api/v1/user-dashboard', (req, res) => {
  res.json({ message: 'Welcome user!' });
});

// Admin Route
app.post('/api/v1/users/create', (req, res) => {
  const roles = getRolesFromToken(req.headers.authorization);

  if (!roles.includes('admin')) {
    return res.status(403).json({ 
      error: 'Forbidden', 
      message: 'Access denied: Requires admin role.' 
    });
  }

  res.json({ message: 'Success: Admin created a new resource!' });
});


app.listen(port, () => {
    console.log(`Express Server running at http://localhost:${port}`);
});