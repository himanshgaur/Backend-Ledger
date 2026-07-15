const userModel = require('../models/user.model');
const jwt = require('jsonwebtoken');
const emailService = require('../services/email.service');
const tokenBlackListModel = require("../models/blackList.model")



/* 
* - user Register controller
* - POST /api/auth/register
*/
async function userRegisterController(req, res) {
    const { email, password, name } = req.body;

    const isExists = await userModel.findOne({ email: email });

    if(isExists){
        return res.status(400).json({
            message: "User already exists",
            status: "error"
        })
    }

    const user = new userModel({
        email, password, name, systemUser: true
    })

    await user.save();

    const token = jwt.sign({userId: user._id}, process.env.JWT_SECRET, {expiresIn: '3d'});


    res.cookie('token', token)

    res.status(201).json({
        user:{
            _id:user._id,
            email:user.email,
            name:user.name,
        },
        token: token,
    })

    await emailService.sendRegistrationEmail(user.email, user.name);
    
}

/**
 * - User Login Controller
 * - POST /api/auth/,   
 */

async function userLoginController(req, res) {
    const { email, password } = req.body;

    const user = await userModel.findOne({ email: email }).select('+password');

    if(!user){
        return res.status(400).json({
            message: "User not found",
            status: "error"
        })
    }

    const isValidPassword = await user.comparePassword(password);

    if(!isValidPassword){
        return res.status(400).json({
            message: "Invalid password",
            status: "error"
        })
    }
    const token = jwt.sign({userId: user._id}, process.env.JWT_SECRET, {expiresIn: '3d'});


    res.cookie('token', token)

    res.status(200).json({
        user:{
            _id:user._id,
            email:user.email,
            name:user.name,
        },
        token: token,
    })

    
}

async function userLogoutController(req, res) {
    const token = req.cookies.token || req.headers.authorization?.split(" ")[1]

    if(!token){
        return res.status(200).json({
            message: "User logged out successfully"
        })
    }

    res.cookie("token"," ")

    await tokenBlackListModel.create({
        token: token
    })

    res.status(200).json({
        message: "User logged out successfully"
    })

    
}


module.exports = {
    userRegisterController,
    userLoginController,
    userLogoutController
}