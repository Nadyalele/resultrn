const express = require('express');
const cors = require('cors');
const swagger = require('swagger-ui-express');

const app = express();

app.get('/', (req, res) => {
  res.json({ message: 'Recipe Book API works!' });
})

app.use(cors());
app.use(express.json());

// Swagger (можно оставить)
const docs = {
  openapi: '3.0.0',
  info: {
    title: 'Recipe Book API',
    version: '1.0.0',
    description: 'API для публикации рецептов и комментариев'
  },
  servers: [{ url: '/' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      }
    }
  },
  paths: {
    '/api/auth/register': {
      post: {
        summary: 'Регистрация пользователя',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'Иван' },
                  email: { type: 'string', example: 'ivan@mail.com' },
                  password: { type: 'string', example: '123456' }
                }
              }
            }
          }
        },
        responses: {
          201: { description: 'Успешно создан' },
          409: { description: 'Email уже занят' }
        }
      }
    },
    '/api/auth/login': {
      post: {
        summary: 'Авторизация пользователя',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  email: { type: 'string', example: 'ivan@mail.com' },
                  password: { type: 'string', example: '123456' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Успешный логин (возвращает токены)' },
          401: { description: 'Неверный пароль' }
        }
      }
    },
    '/api/auth/refresh': {
      post: {
        summary: 'Обновление токенов',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  refreshToken: { type: 'string' }
                }
              }
            }
          }
        }
      }
    },
    '/api/recipes': {
      get: {
        summary: 'Получить список рецептов',
        parameters: [
          { in: 'query', name: 'category', schema: { type: 'string' }, description: 'Фильтр по категории' },
          { in: 'query', name: 'maxTime', schema: { type: 'integer' }, description: 'Максимальное время готовки' },
          { in: 'query', name: 'search', schema: { type: 'string' }, description: 'Поиск по названию' },
          { in: 'query', name: 'page', schema: { type: 'integer', default: 1 }, description: 'Номер страницы' },
          { in: 'query', name: 'limit', schema: { type: 'integer', default: 10 }, description: 'Количество на странице' }
        ],
        responses: { 200: { description: 'Список рецептов' } }
      },
      post: {
        summary: 'Создать рецепт',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  title: { type: 'string', example: 'Борщ' },
                  description: { type: 'string', example: 'Вкусный суп' },
                  ingredients: { type: 'string', example: 'Свекла, капуста' },
                  steps: { type: 'string', example: 'Варить 1 час' },
                  category: { type: 'string', example: 'soup' },
                  cookingTime: { type: 'integer', example: 60 }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Рецепт создан' }, 401: { description: 'Нет токена' } }
      }
    },
    '/api/recipes/{id}': {
      get: {
        summary: 'Получить рецепт',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Рецепт' }, 404: { description: 'Не найден' } }
      },
      put: {
        summary: 'Изменить рецепт',
        security: [{ bearerAuth: [] }],
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
        requestBody: {
          content: { 'application/json': { schema: { type: 'object', properties: { title: { type: 'string' } } } } }
        },
        responses: { 200: { description: 'Обновлен' }, 403: { description: 'Это не ваш рецепт' } }
      },
      delete: {
        summary: 'Удалить рецепт',
        security: [{ bearerAuth: [] }],
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
        responses: { 204: { description: 'Удален' }, 403: { description: 'Нет прав' } }
      }
    },
    '/api/recipes/{id}/comments': {
      get: {
        summary: 'Получить комментарии',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Список комментариев' } }
      },
      post: {
        summary: 'Создать комментарий',
        security: [{ bearerAuth: [] }],
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  text: { type: 'string', example: 'Очень вкусно!' },
                  rating: { type: 'integer', example: 5 }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Комментарий создан' } }
      }
    },
    '/api/comments/{id}': {
      put: {
        summary: 'Изменить комментарий',
        security: [{ bearerAuth: [] }],
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
        requestBody: {
          content: { 'application/json': { schema: { type: 'object', properties: { text: { type: 'string' } } } } }
        }
      },
      delete: {
        summary: 'Удалить комментарий',
        security: [{ bearerAuth: [] }],
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
        responses: { 204: { description: 'Удален' } }
      }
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