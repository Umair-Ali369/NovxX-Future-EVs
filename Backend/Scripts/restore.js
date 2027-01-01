require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const { EJSON } = mongoose.mongo.BSON;

// Usage: node scripts/restore.js <backup-folder> <target-database-name>
const [folder, targetDb] = process.argv.slice(2);

(async () => {
  if (!folder || !targetDb) {
    console.error("Usage: node scripts/restore.js <backup-folder> <target-database-name>");
    process.exit(1);
  }

  await mongoose.connect(process.env.RESTORE_MONGO_URL || process.env.BACKUP_MONGO_URL, { dbName: targetDb, serverSelectionTimeoutMS: 15000 });
  const db = mongoose.connection.db;

  const files = fs.readdirSync(folder).filter((f) => f.endsWith(".json"));
  for (const file of files) {
    const name = file.replace(".json", "");
    const docs = EJSON.parse(fs.readFileSync(path.join(folder, file), "utf8"));
    await db.collection(name).deleteMany({});
    if (docs.length) await db.collection(name).insertMany(docs);
    console.log(`${name}: restored ${docs.length} documents into "${targetDb}"`);
  }

  await mongoose.disconnect();
})().catch((err) => {
  console.error("Restore failed:", err.message);
  process.exit(1);
});