const nodemailer=require("nodemailer")
let dotenv = require('dotenv').config()

let mail=async(email,username)=>{
//step1 : create a transport
let transporter=await nodemailer.createTransport({
    service:'gmail',
    auth:{
        user:process.env.GMAIL_USER,
        pass:process.env.GMAIL_PASS
    }
})

//step2 : compose a message
let message={
    from: process.env.GMAIL_USER, // sender address
    to: email, // list of recipients
    subject: "Account Creation", // subject line
    text: `Hi, ${username} your account is successfully created`, // plain text body
    html: "<b>registration</b>", // HTML body
}

//step3: send a mail
await transporter.sendMail(message)
console.log("Email sent✅")
}
module.exports=mail
