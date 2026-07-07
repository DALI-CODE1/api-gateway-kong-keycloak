const express = require('express');
const mongoose = require('mongoose');

const app = express();
const port = 5000;

app.use(express.json());

// Clear connection URI string specifying the database ('summer_dev') and auth source
const dbURI = "mongodb://localhost:56332/summer_dev?directConnection=true";

// Connect using Mongoose's built-in promise handler
mongoose.connect(dbURI)
    .then(() => console.log("Connected to MongoDB via Docker using Mongoose!"))
    .catch(err => console.error("Failed to connect to MongoDB:", err));

//DEFINE THE SCHEMA & AUTOMATIC INDEXING
const studentSchema = new mongoose.Schema({
    name: { 
        type: String, 
        required: true, 
        index: true
    },
    age: Number,
    gpa: Number,
    track: String,
});

// Create the model wrapper
const Student = mongoose.model('Student', studentSchema);


// --- CRUD ENDPOINTS ---


// --- ATLAS SEARCH AUTOCOMPLETE ENDPOINT ---
app.get('/api/students/search', async (req, res) => {
    try {
        const searchQuery = req.query.q; // Captures whatever is typed, e.g., ?q=Mu
        
        if (!searchQuery) {
            return res.status(400).json({ error: "Query parameter 'q' is required" });
        }

        // Using an aggregation pipeline because Atlas Search operates as a native pipeline stage ($search)
        const results = await Student.aggregate([
            {
                $search: {
                    index: "student-autocomplete", // Must match the index ID created in terminal
                    autocomplete: {
                        query: searchQuery,
                        path: "name", // Searching the 'name' field
                        tokenOrder: "any"
                    }
                }
            },
            {
                $project: {
                    _id: 1,
                    name: 1,
                    track: 1,
                }
            }
        ]);

        res.status(200).json(results);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});



// CREATE (POST): Add a new student
app.post('/api/students', async (req, res) => {
    try {
        // Mongoose automatically validates req.body against your studentSchema
        const newStudent = new Student(req.body); 
        const savedStudent = await newStudent.save();
        
        res.status(201).json({ message: "Student added!", id: savedStudent._id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// READ ALL (GET): Fetch all students
app.get('/api/students', async (req, res) => {
    try {
        // .find({}) with no parameters grabs everything
        const students = await Student.find({});
        res.status(200).json(students);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// READ ONE (GET): Fetch a specific student by ID
app.get('/api/students/:id', async (req, res) => {
    try {
        const studentId = req.params.id;
        
        // Mongoose handles the string-to-ObjectId conversion for you behind the scenes!
        const student = await Student.findById(studentId);
        
        if (!student) return res.status(404).json({ message: "Student not found" });
        res.status(200).json(student);
    } catch (err) {
        res.status(500).json({ error: "Invalid ID format or server error" });
    }
});



// UPDATE (PUT): Update a student's data by ID
app.put('/api/students/:id', async (req, res) => {
    try {
        const studentId = req.params.id;
        const updatedData = req.body;

        // findByIdAndUpdate automatically wraps the query and handles updating fields
        const student = await Student.findByIdAndUpdate(studentId, updatedData, { new: true });

        if (!student) return res.status(404).json({ message: "Student not found" });
        res.status(200).json({ message: "Student updated successfully!", student });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE (DELETE): Remove a student by ID
app.delete('/api/students/:id', async (req, res) => {
    try {
        const studentId = req.params.id;
        const student = await Student.findByIdAndDelete(studentId);

        if (!student) return res.status(404).json({ message: "Student not found" });
        res.status(200).json({ message: "Student deleted from database." });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


// Start listening for web requests
app.listen(port, () => {
    console.log(`Express Server running at http://localhost:${port}`);
});