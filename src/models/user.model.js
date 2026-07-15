const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');



const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: [true,"Email is required for creating a user "],
        trim: true,
        lowercase: true,
        match: [/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, "Please enter a valid email"],
        unique: [true, "Email already exists"]
    },
    name:{
        type: String,
        required: [true, "Name is required"]
    },
    password: {
        type: String,
        required: [true, "Password is required"],
        minlength: [6, "Password must be at least 6 characters long"],
        select: false // Exclude password from query results by default
    },
    systemUser:{
        type: Boolean,
        // default: false,
        immutable: true,
        select: true // Exclude systemUser from query results by default
    }
},{
    timestamps: true
})

userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) {
        return 
    }

    const hash = await bcrypt.hash(this.password, 10);
    this.password = hash;
    return 
})

userSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
}

const userModel = mongoose.model('User', userSchema);

module.exports = userModel;