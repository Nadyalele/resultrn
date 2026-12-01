module.exports = (err, req, res, next) => {
  console.error(err);

  if (err.code === 'P2002') {
    return res.status(409).json({ message: 'Email уже существует' });
  }

  res.status(500).json({ message: 'Ошибка сервера' });
};