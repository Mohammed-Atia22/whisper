import { Question } from '../models/Question.js';
import { User } from '../models/User.js';

export async function listGlobalFeed(req, res, next) {
  // TODO:
  // Hint: filter status='answered', visibility='public'.
  // Optional ?tag=xxx: first find user ids with that tag (User.find({tags: xxx}).distinct('_id')),
  //   then add recipient: { $in: ids } to the filter. If no users match, return empty page.
  // Populate recipient with: username displayName avatarUrl tags.
  // Sort answeredAt desc. Pagination envelope { data, page, limit, total, totalPages }.
  // See: docs/API.md "GET /api/feed", tester/tests/global-feed.test.js
  // throw new Error('not implemented');
  try {
    const tag = req.query.tag;
    const page = Math.max(parseInt(req.query.page)||1,1);
    const limit = Math.min(parseInt(req.query.limit)||10,50);
    const skip = (page-1)*limit;
    const filter = {
      status:'answered',
      visibility:'public',
    };
    if(tag){
      const userIds = await User.find({tags:tag}).distinct('_id');
      if(userIds.length===0){
        return res.json({
          data: [],
          page,
          limit,
          total: 0,
          totalPages: 0,
        });
      }
      filter.recipient = {$in:userIds}
    }
    const [questions, total] = await Promise.all([
      Question.find(filter)
        .populate('recipient', 'username displayName avatarUrl tags')
        .sort({ answeredAt: -1 })
        .skip(skip)
        .limit(limit),

      Question.countDocuments(filter),
    ]);

    // 5) Response
    res.json({
      data: questions,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error)
  }
}
