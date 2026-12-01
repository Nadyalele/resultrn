const router = require('express').Router();
const comment = require('../controllers/commentController');
const { auth } = require('../middlewares/auth');

router.put('/:id', auth, comment.update);
router.delete('/:id', auth, comment.remove);

module.exports = router;