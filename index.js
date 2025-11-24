import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { MongoClient } from "mongodb";

// Load environment variables FIRST
dotenv.config();

// Create Express app
const app = express();

// Middleware
app.use(cors());
app.use(express.json()); // replaces body-parser

// Server configuration
const PORT = process.env.PORT ?? 8081;
const HOST = process.env.HOST ?? "0.0.0.0";

// MongoDB
const MONGO_URI = process.env.MONGO_URI;
const DBNAME = process.env.DBNAME;
const COLLECTION = process.env.COLLECTION;

const client = new MongoClient(MONGO_URI);
const db = client.db(DBNAME);

// Start server
app.listen(PORT, HOST, () => {
    console.log(`Server running at http://${HOST}:${PORT} or http://localhost:${PORT}`);
});

app.get("/contacts", async (req, res) => {
    await client.connect();
    console.log("Node connected successfully to GET MongoDB");
    const query = {};
    const results = await db
        .collection(COLLECTION)
        .find(query)
        .limit(100)
        .toArray();
    console.log(results);
    res.status(200).json(results);
});

app.get("/contacts/:name", async (req, res) => {
    await client.connect();
    console.log("Node connected successfully to GET MongoDB");
    const query = { contact_name: req.params.name };
    const results = await db
        .collection(COLLECTION)
        .find(query)
        .limit(100)
        .toArray();
    console.log(results);
    res.status(200).json(results);
});

app.post("/contacts", async (req, res) => {
    try {
        if (!req.body || Object.keys(req.body).length === 0) {
            return res.status(400).send({ message: 'Bad request: No data provided.' });
        }

        const { contact_name, phone_number, message, image_url } = req.body;

        await client.connect();
        console.log("Node connected successfully to GET MongoDB");
        const query = {};

        // Reference collection
        const contactsCollection = db.collection(COLLECTION);

        // Check if contact already exists
        const existingContact = await contactsCollection.findOne({
            contact_name: contact_name,
        });

        if (existingContact) {
            return res.status(409).json({
                message: `Contact with name '${contact_name}' already exists.`,
            });
        }

        const newDocument = {
            contact_name,
            phone_number,
            message,
            image_url,
        };
        console.log(newDocument);

        const result = await contactsCollection.insertOne(newDocument);
        console.log("Document inserted:", result);

        // Acknowledge frontend
        res.status(201);
        res.json({ message: "New contact added successfully" });
    } catch (error) {
        console.error("Error in POST /contacts:", error);
        res.status(500);
        res.json({ message: "Failed to add contact: " + error.message });
    } finally {
        await client.close();
    }
});

app.delete("/contacts/:name", async (req, res) => {
    try {
        // Read parameter id
        const name = req.params.name;
        console.log("Contact to delete: ", name);

        // Connect to MongoDB
        await client.connect();
        console.log("Node connected successfully to GET MongoDB");

        // Reference collection
        const contactsCollection = db.collection(COLLECTION);

        // Check if contact already exists
        const existingContact = await contactsCollection.findOne({
            contact_name: name,
        });

        if (!existingContact) {
            return res.status(409).json({
                message: `Contact with name ${name} does NOT exists.`,
            });
        }

        // Define query
        const query = { contact_name: name };
        // Delete one contact
        const results = await db.collection("contacts").deleteOne(query);

        // Response to client
        res.status(200);
        // res.send(results)
        res.send({ message: `Contact ${name} was DELETED successfully.`});
    } catch (error) {
        console.error("Error deleting robot: ", error);
        res.status(500).send({ message: 'Internal Server Error: ' + error});
    }
});

app.put("/contacts/", async (req, res) => {
    try {
        if (!req.body || Object.keys(req.body).length === 0) {
            return res.status(400).send({ message: 'Bad request: No data provided.' });
        }

        const { contact_name, phone_number, message, image_url } = req.body;

        console.log(req.body);

        await client.connect();
        console.log("Node connected successfully to GET MongoDB");

        // Reference collection
        const contactsCollection = db.collection(COLLECTION);

        const existingContact = await contactsCollection.findOne({
            contact_name: contact_name,
        });
        
        // Check if contact does not exist
        if (!existingContact) {
            return res.status(409).json({
                message: `Contact with name ${contact_name} does NOT exists.`,
            });
        }

        const newInfo = {
            $set: {
                phone_number: phone_number, 
                message: message,
                message_timestamp: new Date().toISOString(),
                image_url: image_url
            }
        };

        const query = {
            contact_name: contact_name
        };

        const results = await db.collection("contacts").updateOne(query, newInfo);

        // Response to client
        res.status(200);
        res.send({ message: `Contact ${contact_name} was UPDATED successfully.`});
    } catch (error) {
        console.error("Error in PUT /contacts:", error);
        res.status(500);
        res.json({ message: "Failed to update contact: " + error.message });
    } finally {
        // await client.close(); ?
    }
});
