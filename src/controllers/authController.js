const prisma = require('../config/prisma');
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken');

const asyncHandler = require('../utils/asyncHandler');

const tokens = user => ({
  accessToken: jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  ),
  refreshToken: jwt.sign(
    { id: user.id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  )
});

exports.register = asyncHandler(async (req, res) => {
  const { email, password, name } = req.body;

  if (!email || !password || !name || password.length < 6) {
    return res.status(400).json({ message: 'Проверьте данные' });
  }

  const user = await prisma.user.create({
    data: {
      email,
      name,
      passwordHash: await bcrypt.hash(password, 10)
    }
  });

  res.status(201).json({
    id: user.id,
    email: user.email,
    name: user.name
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: 'Неверный email или пароль' });
  }

  res.json(tokens(user));
});

exports.refresh = asyncHandler(async (req, res) => {
  try {
    const { refreshToken } = req.body;

    const data = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await prisma.user.findUnique({ where: { id: data.id } });

    if (!user) {
      return res.status(401).json({ message: 'Пользователь не найден' });
    }

    res.json(tokens(user));
  } catch {
    res.status(401).json({ message: 'Неверный refresh token' });
  }
});