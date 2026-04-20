import { User } from '../models/User.js';
import { HttpError } from '../middleware/errorHandler.js';

export async function getPublicProfile(req, res, next) {
  try {
    // TODO:
    // Hint: User.findOne({ username }). 404 if missing. Exclude email + passwordHash from response.
    const {username} = req.params;
    const user = await User.findOne({username}).select('-email -passwordHash');
    if(!user) return res.status(404).json({message:"user not found"});
    // See: docs/API.md "GET /api/users/:username", tester/tests/profile.test.js
    return res.status(200).json({user:user});
    // throw new Error('not implemented');
  } catch (error) {
    next(error);
  }
}

export async function updateMe(req, res, next) {
  // TODO:
  // Hint: whitelist fields a user may update: displayName, bio, avatarUrl, acceptingQuestions, tags.
  // Silently IGNORE username / email even if sent — they are immutable here.
  // Use findByIdAndUpdate with { new: true, runValidators: true }.
  // See: docs/API.md "PATCH /api/users/me", tester/tests/profile.test.js
  try {
    const id = req.user.id;
    const allowedFields = [
      "displayName",
      "bio",
      "avatarUrl",
      "acceptingQuestions",
      "tags"
    ];

    const updates = {};

    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }
    const update = await User.findByIdAndUpdate(id,updates,{new: true,runValidators: true}).select('-username -email');
    if(!update) return res.status(404).json({message:'user not found'});
    res.status(200).json({user:update});
  } catch (error) {
    next(error);
  }
  // throw new Error('not implemented');
}
