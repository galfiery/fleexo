import { Body } from '@nestjs/common';
import type { z } from 'zod';
import { ZodValidationPipe } from './zod-validation.pipe';

/**
 * The request body, checked against a Zod schema by ZodValidationPipe:
 * `@ZodBody(schema) body: SchemaInput`. The parameter receives the parsed
 * value; any other body answers 400.
 *
 * Type the parameter with a type-only import (`import type`): with
 * isolatedModules and emitDecoratorMetadata, a type in a decorated signature
 * must not be a value import.
 */
export const ZodBody = <Schema extends z.ZodType>(
  schema: Schema,
): ParameterDecorator => Body(new ZodValidationPipe(schema));
