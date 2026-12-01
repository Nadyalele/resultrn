require('dotenv').config();

const request = require('supertest');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs')

const app = require('../src/app');
const prisma = require('../src/config/prisma');

let user, other, admin;
let token, otherToken, adminToken;
let recipe;

beforeEach(async () => {
  await prisma.comment.deleteMany();
  await prisma.recipe.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('123456', 10);

  user = await prisma.user.create({
    data: {
      name: 'Anna',
      email: 'anna@test.com',
      passwordHash
    }
  });

  other = await prisma.user.create({
    data: {
      name: 'Peter',
      email: 'peter@test.com',
      passwordHash
    }
  });

  admin = await prisma.user.create({
    data: {
      name: 'Admin',
      email: 'admin@test.com',
      passwordHash,
      role: 'admin'
    }
  });

  token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET
  );

  otherToken = jwt.sign(
    { id: other.id, role: other.role },
    process.env.JWT_SECRET
  );

  adminToken = jwt.sign(
    { id: admin.id, role: admin.role },
    process.env.JWT_SECRET
  );

  recipe = await prisma.recipe.create({
    data: {
      title: 'Cake',
      description: 'Sweet cake',
      ingredients: 'Flour, sugar',
      steps: 'Mix and bake',
      category: 'dessert',
      cookingTime: 30,
      authorId: other.id
    }
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Recipe Book API', () => {

  test('1. Registration success', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'New User',
        email: 'new@test.com',
        password: '123456'
      });

    expect(res.status).toBe(201);
  });

  test('2. Duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Anna',
        email: 'anna@test.com',
        password: '123456'
      });

    expect(res.status).toBe(409);
  });

  test('3. Login success', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'anna@test.com',
        password: '123456'
      });

    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
  });

  test('4. Wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'anna@test.com',
        password: 'wrong'
      });

    expect(res.status).toBe(401);
  });

  test('5. Create recipe with token', async () => {
    const res = await request(app)
      .post('/api/recipes')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Soup',
        description: 'Good soup',
        ingredients: 'Water',
        steps: 'Boil',
        category: 'soup',
        cookingTime: 20
      });

    expect(res.status).toBe(201);
  });

  test('6. Create recipe without token', async () => {
    const res = await request(app)
      .post('/api/recipes')
      .send({ title: 'Soup' });

    expect(res.status).toBe(401);
  });

  test('7. Filter and pagination', async () => {
    await prisma.recipe.create({
      data: {
        title: 'Ice cream',
        description: 'Cold dessert',
        ingredients: 'Milk',
        steps: 'Freeze',
        category: 'dessert',
        cookingTime: 10,
        authorId: user.id
      }
    });

    const res = await request(app)
      .get('/api/recipes?category=dessert&maxTime=30&page=1&limit=1');

    expect(res.status).toBe(200);
    expect(res.body.recipes.length).toBe(1);
    expect(res.body.total).toBe(2);
  });

  test('8. Update own recipe', async () => {
    const ownRecipe = await prisma.recipe.create({
      data: {
        title: 'My cake',
        description: 'Cake',
        ingredients: 'Flour',
        steps: 'Bake',
        category: 'dessert',
        cookingTime: 20,
        authorId: user.id
      }
    });

    const res = await request(app)
      .put(`/api/recipes/${ownRecipe.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Updated cake' });

    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Updated cake');
  });

  test('9. Update чужой recipe', async () => {
    const res = await request(app)
      .put(`/api/recipes/${recipe.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Changed' });

    expect(res.status).toBe(403);
  });

  test('10. Admin deletes чужой recipe', async () => {
    const res = await request(app)
      .delete(`/api/recipes/${recipe.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(204);
  });

  test('11. User cannot delete чужой comment', async () => {
    const comment = await prisma.comment.create({
      data: {
        text: 'Good!',
        userId: other.id,
        recipeId: recipe.id
      }
    });

    const res = await request(app)
      .delete(`/api/comments/${comment.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
  });

  test('12. Refresh token', async () => {
    const refreshToken = jwt.sign(
      { id: user.id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );

    const res = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken });

    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
  });

});