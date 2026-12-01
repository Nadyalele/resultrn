const prisma = require('../config/prisma');
const asyncHandler = require('../utils/asyncHandler');

exports.getAll = asyncHandler(async (req, res) => {
  const recipeId = Number(req.params.id);
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

  if (!await prisma.recipe.findUnique({ where: { id: recipeId } })) {
    return res.status(404).json({ message: 'Рецепт не найден' });
  }

  const [comments, total] = await Promise.all([
    prisma.comment.findMany({
      where: { recipeId },
      skip: (page - 1) * limit,
      take: limit,
      include: { user: { select: { id: true, name: true } } }
    }),
    prisma.comment.count({ where: { recipeId } })
  ]);

  res.json({ comments, total, page, pages: Math.ceil(total / limit) });
});

exports.create = asyncHandler(async (req, res) => {
  const recipeId = Number(req.params.id);
  const { text, rating } = req.body;

  if (!text || (rating !== undefined &&
      (!Number.isInteger(rating) || rating < 1 || rating > 5))) {
    return res.status(400).json({ message: 'Неверные данные' });
  }

  if (!await prisma.recipe.findUnique({ where: { id: recipeId } })) {
    return res.status(404).json({ message: 'Рецепт не найден' });
  }

  const comment = await prisma.comment.create({
    data: { text, rating, recipeId, userId: req.user.id }
  });

  res.status(201).json(comment);
});

exports.update = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const comment = await prisma.comment.findUnique({ where: { id } });

  if (!comment) return res.status(404).json({ message: 'Комментарий не найден' });

  if (comment.userId !== req.user.id) {
    return res.status(403).json({ message: 'Можно менять только свой комментарий' });
  }

  const { text, rating } = req.body;

  if (text !== undefined && !text) {
    return res.status(400).json({ message: 'Текст не может быть пустым' });
  }

  if (rating !== undefined &&
      (!Number.isInteger(rating) || rating < 1 || rating > 5)) {
    return res.status(400).json({ message: 'Рейтинг должен быть от 1 до 5' });
  }

  res.json(await prisma.comment.update({
    where: { id },
    data: { text, rating }
  }));
});

exports.remove = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const comment = await prisma.comment.findUnique({ where: { id } });

  if (!comment) return res.status(404).json({ message: 'Комментарий не найден' });

  if (comment.userId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Нет доступа' });
  }

  await prisma.comment.delete({ where: { id } });

  res.status(204).send();
});