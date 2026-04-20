import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { HttpError } from './errorHandler.js';

export async function authenticate(req, _res, next) {
  // TODO:
  // Hint: read Authorization: Bearer <token>. Verify with jwt.verify(token, JWT_SECRET).
  // Load User.findById(payload.sub). Attach to req.user. Any failure -> 401.
  // See: docs/API.md "Authentication", tester/tests/auth.test.js
  // throw new Error('not implemented');
  try {
    const header = req.headers.authorization;
    if(!header||!header.startsWith('Bearer ')){
      return _res.status(401).json({message:'un authorized'});
    }
    const token = header.split(' ')[1];
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return _res.status(401).json({ message: 'Invalid token' });
    }
    const user = await User.findById(payload.sub);
    if(!user) return _res.status(401).json({message:'no user found'});
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export function signToken(user) {
  // TODO:
  // Hint: jwt.sign({ sub: user.id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN || '7d' })
  try {
    return jwt.sign({sub:user.id},process.env.JWT_SECRET,{expiresIn:'1h'});
  } catch (error) {
    next(error);
  }
  // throw new Error('not implemented');
}
