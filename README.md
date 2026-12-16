# Student Search API

A locally containerized, search-optimized REST API built with Node.js, Express, and Mongoose. This project replaces standard exact-match database queries with an enterprise-grade autocomplete search engine powered by MongoDB Atlas Search .

---

## Key Features

* **Mongoose Data Modeling:** Schema structure and validation layers for student records.
* **Atlas Local Deployment:** Multi-engine database environment containerized via Docker.
* **Full-Text Autocomplete:** Implements an `edgeGram` tokenization strategy for live, as-you-type search matching.
* **Aggregation Pipelines:** Leverages native `$search` and `$project` operators to calculate search relevancy scores on queries.
* **Express Route Optimization:** Structured endpoint hierarchies to prevent routing collision bugs.

---

## Architecture Setup

This application utilizes a specialized Docker image that runs both MongoDB and an integrated Lucene Search engine.

### Core Connections
* **Database Engine Port:** `56332` (Atlas Local Deployment Sandbox)
* **Express API Server:** `http://localhost:5000`

---
---

# How to Run the Project Locally
### Prerequisites
Make sure you have Docker Desktop, Node.js, and mongosh installed on your computer.

#### Step 1:
Fire up the Search Database Container
Ensure your Atlas Local deployment container is active inside Docker:

Bash
```
atlas local deployments start local-demo
```

#### Step 2: 
Register the Autocomplete Index Natively
If the index is missing, connect to your running container via mongosh:

Bash
```
mongosh "mongodb://localhost:56332/summer_dev?directConnection=true"
```

Run the creation command inside the shell.

##### JavaScript

```json
{
  "name": "student-autocomplete",
  "mappings": {
    "dynamic": false,
    "fields": {
      "name": {
        "type": "autocomplete",
        "tokenization": "edgeGram",
        "minGrams": 2,
        "maxGrams": 15
      }
    }
  }
}
```


#### Step 3: 
Seed Sample Data (Optional)
While inside mongosh, add test students to the container:

JavaScript

```json
db.students.insertOne({ name: "Alex Mercer", age: 24, track: "Backend" })

db.students.insertOne({ name: "Amelie Laurent", age: 22, track: "Frontend" })
```
#### Step 4: 
Install Dependencies & Start the Backend Server
Exit the database shell, return to your root project folder, and run:

Bash 
```
npm install
node app.js
```

## API Endpoints & Testing

1. Live Autocomplete Search (Priority Route)
Queries the Lucene indexing engine for partial text tokens.

URL: /api/students/search

##### Method: GET

Query Parameter: q (minimum 2 characters)

Example Test: http://localhost:5000/api/students/search?q=al

---
2. Fetch All Students
Retrieves all documents currently stored in the active container collection.

URL: /api/students

##### Method: GET

---

3. Fetch Single Student by ID
Looks up a specific student record utilizing standard Mongoose ObjectIds.

URL: /api/students/:id

##### Method: GET
