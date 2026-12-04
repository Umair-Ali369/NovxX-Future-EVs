const express = require("express");
const protect = require("../MIddlewares/authMiddleware");
const { changePassword, deleteAccount } = require("../Controller/accountController");
const { submitContact } = require("../Controller/contactController");

const accountRouter = express.Router();

accountRouter.put("/user/change-password", protect, changePassword);
accountRouter.post("/user/delete-account", protect, deleteAccount);
accountRouter.post("/contact", submitContact);

module.exports = accountRouter;
