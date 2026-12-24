const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.1.0',
    info: {
      title: 'Big Ben Administration API',
      version: '1.0.0',
      description:
        'REST API для администрирования сети школ английского языка «Big Ben»: филиалы, клиенты, обучающиеся, группы, зачисления, платежи, отчёты.',
    },
    servers: [{ url: 'http://localhost:8000', description: 'Local' }],
    tags: [
      { name: 'auth', description: 'Аутентификация' },
      { name: 'branches', description: 'Филиалы' },
      { name: 'clients', description: 'Клиенты' },
      { name: 'students', description: 'Обучающиеся' },
      { name: 'groups', description: 'Группы/курсы' },
      { name: 'enrollments', description: 'Зачисления' },
      { name: 'payments', description: 'Платежи' },
      { name: 'reports', description: 'Отчёты' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: { detail: { type: 'string' } },
        },
        Token: {
          type: 'object',
          properties: {
            access_token: { type: 'string' },
            token_type: { type: 'string', example: 'bearer' },
          },
        },
        Branch: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            address: { type: 'string', nullable: true },
            phone: { type: 'string', nullable: true },
            email: { type: 'string', nullable: true },
            status: { type: 'string', enum: ['active', 'inactive'] },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        Client: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            full_name: { type: 'string' },
            phone: { type: 'string', nullable: true },
            email: { type: 'string', nullable: true },
            birth_date: { type: 'string', format: 'date', nullable: true },
            branch_id: { type: 'integer' },
            client_type: { type: 'string', enum: ['student', 'guardian'] },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        Student: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            client_id: { type: 'integer' },
            status: { type: 'string', enum: ['active', 'expelled', 'graduated'] },
            enrollment_date: { type: 'string', format: 'date' },
          },
        },
        Group: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            branch_id: { type: 'integer' },
            teacher_name: { type: 'string', nullable: true },
            start_date: { type: 'string', format: 'date', nullable: true },
            end_date: { type: 'string', format: 'date', nullable: true },
            status: { type: 'string' },
          },
        },
        Enrollment: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            student_id: { type: 'integer' },
            group_id: { type: 'integer' },
            enrolled_at: { type: 'string', format: 'date-time' },
            status: { type: 'string' },
          },
        },
        Payment: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            student_id: { type: 'integer' },
            branch_id: { type: 'integer' },
            amount: { type: 'number', format: 'decimal', example: 15000.0 },
            payment_type: { type: 'string', enum: ['tuition', 'other'] },
            description: { type: 'string', nullable: true },
            payment_date: { type: 'string', format: 'date-time' },
          },
        },
        IncomeByBranch: {
          type: 'object',
          properties: {
            branch_id: { type: 'integer' },
            branch_name: { type: 'string' },
            total: { type: 'number' },
            count: { type: 'integer' },
          },
        },
        EnrollmentDynamics: {
          type: 'object',
          properties: {
            branch_id: { type: 'integer' },
            branch_name: { type: 'string' },
            active_students: { type: 'integer' },
            new_students: { type: 'integer' },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
    paths: {
      // ============ AUTH ============
      '/api/v1/auth/login': {
        post: {
          tags: ['auth'],
          summary: 'Login',
          security: [],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['username', 'password'],
                  properties: {
                    username: { type: 'string', example: 'admin' },
                    password: { type: 'string', example: 'admin123' },
                  },
                },
                example: { username: 'admin', password: 'admin123' },
              },
            },
          },
          responses: {
            200: {
              description: 'JWT token',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/Token' } },
              },
            },
            401: { description: 'Invalid credentials' },
          },
        },
      },

      // ============ BRANCHES ============
      '/api/v1/branches': {
        get: {
          tags: ['branches'],
          summary: 'List branches',
          responses: {
            200: {
              description: 'OK',
              content: {
                'application/json': {
                  schema: { type: 'array', items: { $ref: '#/components/schemas/Branch' } },
                },
              },
            },
          },
        },
        post: {
          tags: ['branches'],
          summary: 'Create branch',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name'],
                  properties: {
                    name: { type: 'string', example: 'Северный' },
                    address: { type: 'string', nullable: true, example: 'г. Москва, ул. Дмитровская, 5' },
                    phone: { type: 'string', nullable: true, example: '+7 495 000-00-00' },
                    email: { type: 'string', nullable: true, example: 'north@bigben.ru' },
                    status: { type: 'string', enum: ['active', 'inactive'], default: 'active' },
                  },
                },
                example: { name: 'Северный' },
              },
            },
          },
          responses: {
            201: {
              description: 'Created',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/Branch' } },
              },
            },
            400: { description: 'Validation error' },
            401: { description: 'Unauthorized' },
            403: { description: 'Insufficient permissions' },
          },
        },
      },
      '/api/v1/branches/{id}': {
        get: {
          tags: ['branches'],
          summary: 'Get branch',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: {
            200: {
              description: 'OK',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/Branch' } },
              },
            },
            404: { description: 'Not found' },
          },
        },
        patch: {
          tags: ['branches'],
          summary: 'Update branch',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    address: { type: 'string', nullable: true },
                    phone: { type: 'string', nullable: true },
                    email: { type: 'string', nullable: true },
                    status: { type: 'string', enum: ['active', 'inactive'] },
                  },
                },
                example: { status: 'inactive' },
              },
            },
          },
          responses: {
            200: {
              description: 'Updated',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/Branch' } },
              },
            },
            400: { description: 'No fields to update' },
            404: { description: 'Not found' },
          },
        },
        delete: {
          tags: ['branches'],
          summary: 'Deactivate branch',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: {
            204: { description: 'No Content' },
            404: { description: 'Not found' },
          },
        },
      },

      // ============ CLIENTS ============
      '/api/v1/clients': {
        get: {
          tags: ['clients'],
          summary: 'List clients',
          parameters: [
            { name: 'branch_id', in: 'query', required: false, schema: { type: 'integer' } },
            { name: 'client_type', in: 'query', required: false, schema: { type: 'string', enum: ['student', 'guardian'] } },
          ],
          responses: {
            200: {
              description: 'OK',
              content: {
                'application/json': {
                  schema: { type: 'array', items: { $ref: '#/components/schemas/Client' } },
                },
              },
            },
          },
        },
        post: {
          tags: ['clients'],
          summary: 'Create client',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['full_name', 'branch_id'],
                  properties: {
                    full_name: { type: 'string', example: 'Иванов Иван Иванович' },
                    phone: { type: 'string', nullable: true, example: '+7 900 000-00-00' },
                    email: { type: 'string', nullable: true, example: 'ivanov@example.com' },
                    birth_date: { type: 'string', format: 'date', nullable: true, example: '2005-05-15' },
                    branch_id: { type: 'integer', example: 1 },
                    client_type: { type: 'string', enum: ['student', 'guardian'], default: 'student' },
                  },
                },
                example: {
                  full_name: 'Иванов Иван Иванович',
                  phone: '+7 900 000-00-00',
                  branch_id: 1,
                  client_type: 'student',
                },
              },
            },
          },
          responses: {
            201: {
              description: 'Created',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/Client' } },
              },
            },
            400: { description: 'Branch not found or validation error' },
          },
        },
      },
      '/api/v1/clients/{id}': {
        get: {
          tags: ['clients'],
          summary: 'Get client',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: {
            200: {
              description: 'OK',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/Client' } },
              },
            },
            404: { description: 'Not found' },
          },
        },
        patch: {
          tags: ['clients'],
          summary: 'Update client',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    full_name: { type: 'string' },
                    phone: { type: 'string', nullable: true },
                    email: { type: 'string', nullable: true },
                    birth_date: { type: 'string', format: 'date', nullable: true },
                    branch_id: { type: 'integer' },
                    client_type: { type: 'string', enum: ['student', 'guardian'] },
                  },
                },
                example: { phone: '+7 900 111-11-11' },
              },
            },
          },
          responses: {
            200: {
              description: 'Updated',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/Client' } },
              },
            },
            400: { description: 'No fields to update' },
            404: { description: 'Not found' },
          },
        },
      },

      // ============ STUDENTS ============
      '/api/v1/students': {
        get: {
          tags: ['students'],
          summary: 'List students',
          parameters: [
            { name: 'status', in: 'query', required: false, schema: { type: 'string', enum: ['active', 'expelled', 'graduated'] } },
          ],
          responses: {
            200: {
              description: 'OK',
              content: {
                'application/json': {
                  schema: { type: 'array', items: { $ref: '#/components/schemas/Student' } },
                },
              },
            },
          },
        },
        post: {
          tags: ['students'],
          summary: 'Create student',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['client_id'],
                  properties: {
                    client_id: { type: 'integer', example: 1 },
                    status: { type: 'string', enum: ['active', 'expelled', 'graduated'], default: 'active' },
                    enrollment_date: { type: 'string', format: 'date', nullable: true, example: '2026-01-10' },
                  },
                },
                example: { client_id: 1 },
              },
            },
          },
          responses: {
            201: {
              description: 'Created',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/Student' } },
              },
            },
            400: { description: 'Client not found' },
          },
        },
      },
      '/api/v1/students/{id}': {
        get: {
          tags: ['students'],
          summary: 'Get student',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: {
            200: {
              description: 'OK',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/Student' } },
              },
            },
            404: { description: 'Not found' },
          },
        },
        patch: {
          tags: ['students'],
          summary: 'Update student',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', enum: ['active', 'expelled', 'graduated'] },
                    enrollment_date: { type: 'string', format: 'date' },
                  },
                },
                example: { status: 'expelled' },
              },
            },
          },
          responses: {
            200: {
              description: 'Updated',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/Student' } },
              },
            },
            400: { description: 'No fields to update' },
            404: { description: 'Not found' },
          },
        },
      },

      // ============ GROUPS ============
      '/api/v1/groups': {
        get: {
          tags: ['groups'],
          summary: 'List groups',
          parameters: [
            { name: 'branch_id', in: 'query', required: false, schema: { type: 'integer' } },
            { name: 'status', in: 'query', required: false, schema: { type: 'string' } },
          ],
          responses: {
            200: {
              description: 'OK',
              content: {
                'application/json': {
                  schema: { type: 'array', items: { $ref: '#/components/schemas/Group' } },
                },
              },
            },
          },
        },
        post: {
          tags: ['groups'],
          summary: 'Create group',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name', 'branch_id'],
                  properties: {
                    name: { type: 'string', example: 'English A1' },
                    branch_id: { type: 'integer', example: 1 },
                    teacher_name: { type: 'string', nullable: true, example: 'Петрова А.С.' },
                    start_date: { type: 'string', format: 'date', nullable: true, example: '2026-02-01' },
                    end_date: { type: 'string', format: 'date', nullable: true, example: '2026-06-30' },
                    status: { type: 'string', default: 'active' },
                  },
                },
                example: { name: 'English A1', branch_id: 1, teacher_name: 'Петрова А.С.' },
              },
            },
          },
          responses: {
            201: {
              description: 'Created',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/Group' } },
              },
            },
            400: { description: 'Branch not found' },
          },
        },
      },
      '/api/v1/groups/{id}': {
        get: {
          tags: ['groups'],
          summary: 'Get group',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: {
            200: {
              description: 'OK',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/Group' } },
              },
            },
            404: { description: 'Not found' },
          },
        },
        patch: {
          tags: ['groups'],
          summary: 'Update group',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    teacher_name: { type: 'string', nullable: true },
                    start_date: { type: 'string', format: 'date' },
                    end_date: { type: 'string', format: 'date' },
                    status: { type: 'string' },
                  },
                },
                example: { status: 'closed' },
              },
            },
          },
          responses: {
            200: {
              description: 'Updated',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/Group' } },
              },
            },
            400: { description: 'No fields to update' },
            404: { description: 'Not found' },
          },
        },
      },

      // ============ ENROLLMENTS ============
      '/api/v1/enrollments': {
        get: {
          tags: ['enrollments'],
          summary: 'List enrollments',
          parameters: [
            { name: 'student_id', in: 'query', required: false, schema: { type: 'integer' } },
            { name: 'group_id', in: 'query', required: false, schema: { type: 'integer' } },
          ],
          responses: {
            200: {
              description: 'OK',
              content: {
                'application/json': {
                  schema: { type: 'array', items: { $ref: '#/components/schemas/Enrollment' } },
                },
              },
            },
          },
        },
        post: {
          tags: ['enrollments'],
          summary: 'Create enrollment',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['student_id', 'group_id'],
                  properties: {
                    student_id: { type: 'integer', example: 1 },
                    group_id: { type: 'integer', example: 1 },
                    status: { type: 'string', default: 'active' },
                  },
                },
                example: { student_id: 1, group_id: 1 },
              },
            },
          },
          responses: {
            201: {
              description: 'Created',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/Enrollment' } },
              },
            },
            400: { description: 'Student or group not found' },
            409: { description: 'Duplicate enrollment' },
          },
        },
      },
      '/api/v1/enrollments/{id}': {
        patch: {
          tags: ['enrollments'],
          summary: 'Update enrollment',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['status'],
                  properties: {
                    status: { type: 'string', enum: ['active', 'completed', 'cancelled'], example: 'completed' },
                  },
                },
                example: { status: 'completed' },
              },
            },
          },
          responses: {
            200: {
              description: 'Updated',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/Enrollment' } },
              },
            },
            404: { description: 'Not found' },
          },
        },
      },

      // ============ PAYMENTS ============
      '/api/v1/payments': {
        get: {
          tags: ['payments'],
          summary: 'List payments',
          parameters: [
            { name: 'branch_id', in: 'query', required: false, schema: { type: 'integer' } },
            { name: 'student_id', in: 'query', required: false, schema: { type: 'integer' } },
            { name: 'date_from', in: 'query', required: false, schema: { type: 'string', format: 'date-time' } },
            { name: 'date_to', in: 'query', required: false, schema: { type: 'string', format: 'date-time' } },
          ],
          responses: {
            200: {
              description: 'OK',
              content: {
                'application/json': {
                  schema: { type: 'array', items: { $ref: '#/components/schemas/Payment' } },
                },
              },
            },
          },
        },
        post: {
          tags: ['payments'],
          summary: 'Create payment',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['student_id', 'branch_id', 'amount'],
                  properties: {
                    student_id: { type: 'integer', example: 1 },
                    branch_id: { type: 'integer', example: 1 },
                    amount: { type: 'number', format: 'decimal', example: 15000.0 },
                    payment_type: { type: 'string', enum: ['tuition', 'other'], default: 'tuition' },
                    description: { type: 'string', nullable: true, example: 'Оплата за январь' },
                    payment_date: { type: 'string', format: 'date-time', nullable: true },
                  },
                },
                example: {
                  student_id: 1,
                  branch_id: 1,
                  amount: 15000.0,
                  payment_type: 'tuition',
                  description: 'Оплата за январь',
                },
              },
            },
          },
          responses: {
            201: {
              description: 'Created',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/Payment' } },
              },
            },
            400: { description: 'Student or branch not found' },
          },
        },
      },

      // ============ REPORTS ============
      '/api/v1/reports/income': {
        get: {
          tags: ['reports'],
          summary: 'Income report',
          parameters: [
            { name: 'date_from', in: 'query', required: false, schema: { type: 'string', format: 'date-time' } },
            { name: 'date_to', in: 'query', required: false, schema: { type: 'string', format: 'date-time' } },
          ],
          responses: {
            200: {
              description: 'OK',
              content: {
                'application/json': {
                  schema: { type: 'array', items: { $ref: '#/components/schemas/IncomeByBranch' } },
                },
              },
            },
          },
        },
      },
      '/api/v1/reports/enrollment': {
        get: {
          tags: ['reports'],
          summary: 'Enrollment report',
          parameters: [
            { name: 'date_from', in: 'query', required: false, schema: { type: 'string', format: 'date' } },
          ],
          responses: {
            200: {
              description: 'OK',
              content: {
                'application/json': {
                  schema: { type: 'array', items: { $ref: '#/components/schemas/EnrollmentDynamics' } },
                },
              },
            },
          },
        },
      },
    },
  },
  apis: [],
};

module.exports = swaggerJsdoc(options);