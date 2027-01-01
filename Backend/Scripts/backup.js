require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const { EJSON } = mongoose.mongo.BSON;

(async () => {
  if (!process.env.BACKUP_MONGO_URL) {
    console.error("BACKUP_MONGO_URL missing in Backend/.env");
    process.exit(1);
  }

  const stamp = new Date().toISOString().slice(0, 16).replace("T", "_").replace(":", "-");
  // Outside the repo, so backups can never be pushed to GitHub
  const outDir = path.join(__dirname, "..", "..", "..", "NovxX-Backups", stamp);
  fs.mkdirSync(outDir, { recursive: true });

  await mongoose.connect(process.env.BACKUP_MONGO_URL, {
    dbName: "NovxX-EVs",
    serverSelectionTimeoutMS: 15000,
  });
  console.log("Host:", mongoose.connection.host);
  
  const db = mongoose.connection.db;
  console.log("Database:", db.databaseName);

  const collections = await db.listCollections().toArray();
  for (const { name } of collections) {
    const docs = await db.collection(name).find({}).toArray();
    fs.writeFileSync(path.join(outDir, `${name}.json`), EJSON.stringify(docs, null, 2, { relaxed: false }));
    console.log(`${name}: ${docs.length} documents`);
  }

  console.log(`\nBackup saved to: ${outDir}`);
  await mongoose.disconnect();
})().catch((err) => {
  console.error("Backup failed:", err.message);
  process.exit(1);
});