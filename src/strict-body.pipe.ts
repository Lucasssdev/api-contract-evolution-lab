import {
  ArgumentMetadata,
  BadRequestException,
  ValidationPipe,
} from '@nestjs/common';

/**
 * O ValidationPipe padrão do NestJS deixa passar um corpo em ARRAY quando o
 * DTO só tem campos opcionais (a validação passa "em branco"). Esta extensão
 * rejeita corpos em array quando a rota espera um objeto — exceto quando o
 * parâmetro é declarado como Array (caso de endpoints bulk).
 */
export class StrictBodyValidationPipe extends ValidationPipe {
  transform(value: unknown, metadata: ArgumentMetadata) {
    if (
      metadata.type === 'body' &&
      Array.isArray(value) &&
      metadata.metatype !== Array
    ) {
      throw new BadRequestException('Request body must be an object');
    }
    return super.transform(value, metadata);
  }
}
