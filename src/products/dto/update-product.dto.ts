import { PartialType } from '@nestjs/swagger';
import { CreateProductDto } from './create-product.dto';

/**
 * Corpo aceito por PUT /products/:id.
 * PartialType torna todos os campos opcionais (atualização parcial),
 * e o @nestjs/swagger reflete isso no contrato.
 * skipNullProperties: false — campo ausente é permitido, mas null explícito
 * é rejeitado (null violaria o tipo declarado no contrato).
 */
export class UpdateProductDto extends PartialType(CreateProductDto, {
  skipNullProperties: false,
}) {}
