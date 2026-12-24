require('dotenv').config();
const express = require('express');
const cors = require('cors');

const { errorHandler, notFound } = require('./middleware/error');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/v1/auth', require('./routes/auth'));
app.use('/api/v1/branches', require('./routes/branches'));
app.use('/api/v1/clients', require('./routes/clients'));
app.use('/api/v1/students', require('./routes/students'));
app.use('/api/v1/groups', require('./routes/groups'));
app.use('/api/v1/enrollments', require('./routes/enrollments'));
app.use('/api/v1/payments', require('./routes/payments'));
app.use('/api/v1/reports', require('./routes/reports'));

const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');

app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/openapi.json', (req, res) => res.json(swaggerSpec));

app.use(notFound);
app.use(errorHandler);

const PORT = Number(process.env.PORT || 8000);
app.listen(PORT, () => console.log(`[api] listening on http://localhost:${PORT}`));