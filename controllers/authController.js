import { User } from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import {mongoose} from 'mongoose';
import bcrypt from 'bcryptjs';
import  jwt  from 'jsonwebtoken';

export async function signup(req, res, next) {
  try {
    // TODO:
    // Hint: validate already ran (see routes). Pull { username, email, password, displayName } from req.body.
    const { username, email, password, displayName } = req.body;
    // Check duplicate email/username -> 409. Hash password with User.hashPassword, create user,
    const found = await User.findOne({$or: [{ username }, { email }]});
    if(found) return res.status(409).json({message:"user exists in db"});
    const hashedPassword = await bcrypt.hash(password,4);
    const user = await User.create({username,email,passwordHash:hashedPassword,displayName});
    // signToken(user), respond 201 { token, user }. toJSON stripsf passwordHash automatically.
    const token = jwt.sign({sub:user._id,email:user.email},process.env.JWT_SECRET,{expiresIn:'1h'});
    // Mongo duplicate-key errors (err.code === 11000) must also become 409.
    // See: docs/API.md "POST /api/auth/signup", tester/tests/auth.test.js
    // throw new Error('not implemented');
    return res.status(201).json({token:token,user:user});
  } catch (error) {
    if(error.code === 11000){
      return res.status(409).json({
        message: "Duplicate key error"
    });
  }
  next(error);
  }
}

export async function login(req, res, next) {
  try {
    // TODO:
    const {email,password} = req.body;
    // Hint: find user by email. If missing OR comparePassword fails, 401 with a GENERIC message
    const user = await User.findOne({email});
    if(!user){
      return res.status(401).json({message:"Invalid email or password"});
    }
    // (don't leak which half was wrong). On success return { token, user }.
    const match = await bcrypt.compare(password,user.passwordHash);
    if(!match){
      return res.status(401).json({message:"Invalid email or password"});
    }
    // See: docs/API.md "POST /api/auth/login", tester/tests/auth.test.js
    const token = jwt.sign({sub:user._id,email:user.email},process.env.JWT_SECRET,{expiresIn:'1h'});
    // throw new Error('not implemented');
    return res.status(200).json({user:user,token:token})
  } catch (error) {
    next(error);
  }
}

export async function me(req, res) {
  try {
    // TODO:
    // Hint: authenticate middleware has already attached the user — just return it.
    // See: docs/API.md "GET /api/auth/me", tester/tests/auth.test.js
    // throw new Error('not implemented');
    const user = req.user;
    if(!user) return res.status(401).json({message:'Unauthorized'});
    res.status(200).json(user)
  } catch (error) {
    return res.status(500).json(error);
  }
}
