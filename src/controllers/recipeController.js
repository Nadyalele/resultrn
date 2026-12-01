const prisma = require('../config/prisma');
const asyncHandler = require('../utils/asyncHandler');

exports.getAll = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

  const where = {
    ...(req.query.category && { category: req.query.category }),
    ...(req.query.maxTime && {
      cookingTime: { lte: Number(req.query.maxTime) }
    }),
    ...(req.query.search && {
      title: { contains: req.query.search, mode: 'insensitive' }
    })
  };

  const [recipes, total] = await Promise.all([
    prisma.recipe.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      include: { author: { select: { id: true, name: true } } }
    }),
    prisma.recipe.count({ where })
  ]);

  res.json({ recipes, total, page, pages: Math.ceil(total / limit) });
});

exports.getOne = asyncHandler(async (req, res) => {
  const recipe = await prisma.recipe.findUnique({
    where: { id: Number(req.params.id) },
    include: {
      author: { select: { id: true, name: true } },
      comments: true
    }
  });

  if (!recipe) return res.status(404).json({ message: 'Рецепт не найден' });

  res.json(recipe);
});

exports.create = asyncHandler(async (req, res) => {
  const { title, description, ingredients, steps, category, cookingTime } = req.body;

  if (!title || !description || !ingredients || !steps ||
      !['soup', 'dessert', 'salad', 'other'].includes(category) ||
      !Number.isInteger(cookingTime) || cookingTime <= 0) {
    return res.status(400).json({ message: 'Неверные данные рецепта' });
  }

  const recipe = await prisma.recipe.create({
    data: {
      title, description, ingredients, steps, category, cookingTime,
      authorId: req.user.id
    }
  });

  res.status(201).json(recipe);
});

exports.update = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const recipe = await prisma.recipe.findUnique({ where: { id } });

  if (!recipe) return res.status(404).json({ message: 'Рецепт не найден' });

  if (recipe.authorId !== req.user.id) {
    return res.status(403).json({ message: 'Можно менять только свой рецепт' });
  }

  const { title, description, ingredients, steps, category, cookingTime } = req.body;

  if (category && !['soup', 'dessert', 'salad', 'other'].includes(category)) {
    return res.status(400).json({ message: 'Неверная категория' });
  }

  if (cookingTime !== undefined &&
      (!Number.isInteger(cookingTime) || cookingTime <= 0)) {
    return res.status(400).json({ message: 'Неверное время приготовления' });
  }

  const data = {};
  for (const key of ['title', 'description', 'ingredients', 'steps', 'category', 'cookingTime']) {
    if (req.body[key] !== undefined) data[key] = req.body[key];
  }

  res.json(await prisma.recipe.update({ where: { id }, data }));
});

exports.remove = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const recipe = await prisma.recipe.findUnique({ where: { id } });

  if (!recipe) return res.status(404).json({ message: 'Рецепт не найден' });

  if (recipe.authorId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Нет доступа' });
  }

  await prisma.recipe.delete({ where: { id } });

  res.status(204).send();
});