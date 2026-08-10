import express, { Application, Request, Response } from 'express';
import mongoose from 'mongoose';
import { User, IUser } from './models/user.js';
import { calculateAge } from './utils/age.js';

const app: Application = express();
const port: number = 5000;

app.use(express.json());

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
app.post('/api/users', async (req: Request<{}, {}, IUser>, res: Response) => {
    try {
        const newUser = new User(req.body); 
        const savedUser = await newUser.save();
        
        res.status(201).json({ message: "User created successfully!", id: savedUser._id , name : savedUser.name , role : savedUser.role , birthday : savedUser.birthDate});
    } catch (err: any) {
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





app.listen(port, () => {
    console.log(`Express Server running at http://localhost:${port}`);
});