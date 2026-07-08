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

