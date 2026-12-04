const mongoose = require("mongoose")

const FeedBackSchema = new mongoose.Schema(
    {
        name : {type : String, required : true, maxlength : 80},
        email : {type : String, required : true, maxlength : 254},
        type : {
            type : String, 
            enum : ["feedback", "bug", "question", "other"],
            default : "feedback"
        },
        message : {type : String, required : true, maxlength : 2000}
    },
    { 
        timestamps : true
    }
)

module.exports = mongoose.model("Feedback", FeedBackSchema)