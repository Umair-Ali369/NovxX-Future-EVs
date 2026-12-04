const express = require("express")

const { validateEmail } = require("../MIddlewares/validator")
const { forgotPassword, resetPassword}  = require("../Controller/passwordResetController")

const resetRouter = express.Router()

resetRouter.post("/forgot-password",validateEmail, forgotPassword)
resetRouter.post("/reset-password", resetPassword)

module.exports = resetRouter