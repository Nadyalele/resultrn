const router = require('express').Router();
const recipe = require('../controllers/recipeController');
const comment = require('../controllers/commentController');
const { auth } = require('../middlewares/auth');   

router.get('/', recipe.getAll);
router.get('/:id', recipe.getOne);
router.post('/', auth, recipe.create);
router.put('/:id', auth, recipe.update);
router.delete('/:id', auth, recipe.remove);

router.get('/:id/comments', comment.getAll);
router.post('/:id/comments', auth, comment.create);

module.exports = router;