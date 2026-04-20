import { Question } from '../models/Question.js';
import { User } from '../models/User.js';
import { HttpError } from '../middleware/errorHandler.js';

export async function sendQuestion(req, res, next) {
  // TODO:
  // Hint: find recipient by :username. 404 if missing, 403 if acceptingQuestions === false.
  // Create Question { recipient: recipient._id, body }. Respond 201 WITHOUT recipient field
  // (anonymous send — do not leak sender OR recipient id in the echo).
  // See: docs/API.md "POST /api/users/:username/questions", tester/tests/send-question.test.js
  // throw new Error('not implemented');
  try {
    const {username} = req.params
    const {body} = req.body;
    const recipient = await User.findOne({username});
    if(!recipient) return res.status(404).json({message:'recipient not found'});
    if(recipient.acceptingQuestions === false) return res.status(403).json({ message: 'user is not accepting questions' });
    const question = await Question.create({recipient:recipient._id,body});
    if(question) return res.status(201).json({id:question._id,body:question.body,createdAt:question.createdAt});
  } catch (error) {
    next(error);
  }
}

export async function listInbox(req, res, next) {
  // TODO:
  // Hint: filter { recipient: req.user._id }. Optional ?status=pending|answered|ignored (else 400).
  // Pagination: page (default 1, min 1), limit (default 20, min 1, max 50).
  // Sort createdAt desc. Envelope: { data, page, limit, total, totalPages }.
  // See: docs/API.md "GET /api/questions/inbox", tester/tests/inbox.test.js
  // throw new Error('not implemented');
  try {
    const userId = req.user.id;
    const { status, page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(parseInt(page), 1);
    const limitNum = Math.min(Math.max(parseInt(limit), 1), 50);
    const filter = { recipient: userId };
    if (status) {
      const allowedStatus = ["pending", "answered", "ignored"];
      if (!allowedStatus.includes(status)) {
        return res.status(400).json({ message: "invalid status" });
      }
      filter.status = status;
    }
    const total = await Question.countDocuments(filter);
    const data = await Question.find(filter)
      .sort({ createdAt: -1 }) // newest first
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);
    const totalPages = Math.ceil(total / limitNum);
    return res.status(200).json({
      data,
      page: pageNum,
      limit: limitNum,
      total,
      totalPages
    });
  } catch (error) {
    next(error);
  }
}

async function getOwnedQuestion(id, userId) {
  // TODO:
  // Hint: load by id -> 404 if missing -> 403 if recipient !== userId.
  // Compare as strings (ObjectId). Returns the question doc.
  // throw new Error('not implemented');
  const question = await Question.findById(id);
  if(!question) throw new HttpError(404,'not found');
  if(question.recipient.toString() !== userId) throw new HttpError(403,'fobidden');
  return question;
}

export async function answerQuestion(req, res, next) {
  // TODO:
  // Hint: use getOwnedQuestion for 404/403. Set answer, answeredAt=now, status='answered'.
  // If body has visibility, apply it. Save + return the question.
  // See: docs/API.md "POST /api/questions/:id/answer", tester/tests/answer.test.js
  // throw new Error('not implemented');
  try {
    const {id} = req.params;
    const userId = req.user.id;
    const {answer,visibility} = req.body;
    const question = await getOwnedQuestion(id,userId);
    question.answer = answer;
    question.status = 'answered';
    question.answeredAt = new Date();
    if (visibility !== undefined) {
      question.visibility = visibility;
    }
    await question.save();
    return res.status(200).json(question);
  } catch (error) {
    next(error);
  }
}

export async function updateQuestion(req, res, next) {
  // TODO:
  // Hint: ownership check. Accept any of answer / status / visibility. If answer provided,
  // also set answeredAt + status='answered'. Save + return.
  // See: docs/API.md "PATCH /api/questions/:id", tester/tests/answer.test.js
  // throw new Error('not implemented');
  try {
    const {answer,status,visibility} = req.body;
    const id = req.params.id;
    const userId = req.user.id;
    const question = await getOwnedQuestion(id, userId);
    if (answer !== undefined) {
      question.answer = answer;
      question.status = 'answered';
      question.answeredAt = new Date();
    }
    if (status !== undefined && !answer) {
      question.status = status;
    }
    if (visibility !== undefined) {
      question.visibility = visibility;
    }
    await question.save();
    return res.status(200).json(question);
  } catch (error) {
    next(error)
  }
}

export async function removeQuestion(req, res, next) {
  // TODO:
  // Hint: ownership check, deleteOne, 204 no content.
  // See: docs/API.md "DELETE /api/questions/:id", tester/tests/answer.test.js
  try {
    const id = req.params.id;
    const question = await Question.findById(id);
    if(!question) return res.status(204).json({message:'no question'});
    const userId = req.user.id;
    if(question.recipient.toString()!== userId) return res.status(403).json({message:'Forbidden'});
    await Question.deleteOne({ _id: id, user: userId });
    res.status(204).json(question);
  } catch (error) {
    next(error);
  }
  // throw new Error('not implemented');
}

export async function listPublicFeed(req, res, next) {
  try {
    const { username } = req.params;

    // 1) Find user by username
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // 2) Pagination (same as inbox)
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);
    const skip = (page - 1) * limit;

    // 3) Query conditions
    const filter = {
      recipient: user._id,
      status: 'answered',
      visibility: 'public',
    };

    // 4) Get data
    const [questions, total] = await Promise.all([
      Question.find(filter)
        .select('-recipient') // exclude recipient
        .sort({ answeredAt: -1 }) // newest answered first
        .skip(skip)
        .limit(limit),
      Question.countDocuments(filter),
    ]);

    // 5) Response (same envelope style as inbox)
    res.json({
      data: questions,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}
