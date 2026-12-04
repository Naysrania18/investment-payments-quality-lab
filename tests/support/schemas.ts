import { Ajv } from 'ajv';
import { expect } from '@playwright/test';

// JSON Schemas for the API contract. additionalProperties:false means a new/leaked field fails the test.
export const loginSchema = {
  type: 'object',
  required: ['token', 'userId'],
  additionalProperties: false,
  properties: { token: { type: 'string', minLength: 20 }, userId: { type: 'string' } },
};

export const accountSchema = {
  type: 'object',
  required: ['id', 'ownerId', 'name', 'balanceCents', 'currency'],
  additionalProperties: false,
  properties: {
    id: { type: 'string' },
    ownerId: { type: 'string' },
    name: { type: 'string' },
    balanceCents: { type: 'integer', minimum: 0 },
    currency: { const: 'USD' },
  },
};

export const transferSchema = {
  type: 'object',
  required: ['id', 'fromAccountId', 'toAccountId', 'amountCents', 'status', 'createdAt'],
  additionalProperties: false,
  properties: {
    id: { type: 'string' },
    fromAccountId: { type: 'string' },
    toAccountId: { type: 'string' },
    amountCents: { type: 'integer', minimum: 1 },
    status: { enum: ['PENDING', 'PAID'] },
    createdAt: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}T' },
  },
};

export const errorSchema = {
  type: 'object',
  required: ['error', 'message'],
  additionalProperties: false,
  properties: { error: { type: 'string' }, message: { type: 'string' } },
};

const ajv = new Ajv({ allErrors: true });

export function expectSchema(schema: object, body: unknown) {
  const validate = ajv.compile(schema);
  const valid = validate(body);
  expect(valid, ajv.errorsText(validate.errors)).toBe(true);
}
