const express = require('express');
const cors = require('cors');
const swagger = require('swagger-ui-express');

const app = express();

app.use(cors());
app.use(express.json());

// Swagger (можно оставить)
const docs =  {
  openapi: '3.0.0',
  info: {
    title: 'Recipe Book API',
    version: '1.0.0',
    description: 'API для публикации рецептов и комментариев'
  },
  servers: [{ url: '/' }],
  paths: {
    '/api/auth/register': {
      post: { summary: 'Регистрация пользователя' }
    },
    '/api/auth/login': {
      post: { summary: 'Авторизация пользователя' }
    },
    '/api/auth/refresh': {
      post: { summary: 'Обновление токенов' }
    },
    '/api/recipes': {
      get: { summary: 'Получить список рецептов' },
      post: { summary: 'Создать рецепт' }
    },
    '/api/recipes/{id}': {
      get: { summary: 'Получить рецепт' },
      put: { summary: 'Изменить рецепт' },
      delete: { summary: 'Удалить рецепт' }
    },
    '/api/recipes/{id}/comments': {
      get: { summary: 'Получить комментарии' },
      post: { summary: 'Создать комментарий' }
    },
    '/api/comments/{id}': {
      put: { summary: 'Изменить комментарий' },
      delete: { summary: 'Удалить комментарий' }
    }
  }
};
app.use('/api-docs', swagger.serve, swagger.setup(docs));

// ✅ РАСКОММЕНТИРОВАТЬ:
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/recipes', require('./routes/recipeRoutes'));
app.use('/api/comments', require('./routes/commentRoutes'));

// 404 (оставить)
app.use((req, res) => {
  res.status(404).json({ message: 'Маршрут не найден' });
});

// error handler
app.use(require('./middlewares/error'));

module.exports = app;