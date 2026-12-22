const express = require("express");
const { registerUser, loginUser, dashboard } = require("../Controller/userController");
const protect = require("../MIddlewares/authMiddleware");
const { evCalculator,getPrices } = require("../Controller/calculatorController");
const { getProfile, updateProfile } = require("../Controller/profileController");
const { generateAiInsights, generateWeeklySummary } = require("../Controller/aiInsightsController");
const {validateRegister, validateLogin, validateCalculator} = require("../MIddlewares/validator")

const Router = express.Router();

// Authnetication Routes
Router.post("/user/register",validateRegister, registerUser);
Router.post("/user/login", validateLogin, loginUser)

// Calculator Routes
Router.get("/prices", getPrices)
Router.post("/calculator", protect, validateCalculator, evCalculator)
Router.get("/dashboard", protect, dashboard)

// Profile Routes 
Router.get("/profile", protect, getProfile)
Router.put("/profile", protect, updateProfile)

// AI ROUTES
Router.post("/ai/insights", protect, generateAiInsights)
Router.post("/ai/weekly-summary", protect, generateWeeklySummary)

// 

module.exports = Router
