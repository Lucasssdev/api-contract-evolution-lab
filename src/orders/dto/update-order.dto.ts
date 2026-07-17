import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsString, ValidateIf } from 'class-validator';
import { CreateOrderDto } from './create-order.dto';

/**
 * Corpo aceito por PUT /orders/:id — também permite atualizar o status.
 * skipNullProperties/ValidateIf: campo ausente é permitido, mas null
 * explícito é rejeitado (null violaria o tipo declarado no contrato).
 */
export class UpdateOrderDto extends PartialType(CreateOrderDto, {
  skipNullProperties: false,
}) {
  @ApiProperty({ example: 'shipped', required: false })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  status?: string;
}
