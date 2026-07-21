import bcrypt from 'bcryptjs';

import User from "../models/user.model.js";
import { generateToken } from "../lib/utils.js";

export const signup = async (req, res) => {
    const { email, fullName, password } = req.body
    try {
        if (password.length < 6 ) {
            return res.status(400).json({ message: "Password must be at least  characters" });
        }

        const user = await User.findOne({ email });

        if (user) return res.status(400).json({ message: "Email already existed" });

        // hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = new User({
            fullName,
            email,
            password: hashedPassword
        });

        if(newUser) {
            generateToken(newUser._id, res)
            await newUser.save();

            res.status(201).json({ message: "Sign up successfully" })
        } else {
            res.status(400).json({ message: "invalid user data" })
        }
      
    } catch (err) {
        res.status(500).json({ message: err.message })
    }
};

export const login = async (req, res) => {
    const { email, password } = req.body
    try {
        const user = await User.findOne({ email })

        if(!user) {
            res.status(400).json({ message: "Invalid credential" })
        }

        const isCorrectedPassword = await bcrypt.compare(password, user.password)
        if(!isCorrectedPassword) {
            return res.status(400).json({ message: "Invalid credential" })
        }

        generateToken(user._id, res)
        res.status(200).json({ message: "Logged In successful" })

    } catch (err) {
        console.log("Error in login controller", err.message)
        res.status(500).json({ message: "Internal Server Error"})
    }
};

export const logout = (req, res) => {
    try {
        res.cookie("jwt", "", { maxAge: 0} )
        res.status(200).json({ message: "Logged out successfully"})
    } catch (err) {
        console.log("Error in logout controller", err.message)
        res.status(500).json({ message: "Internal Server Error"})
    }
};