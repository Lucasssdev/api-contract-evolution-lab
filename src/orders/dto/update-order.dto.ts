import { PartialType } from '@nestjs/swagger';
import { CreateOrderDto } from './create-order.dto';

/**
 * Corpo aceito por PUT /orders/:id.
 * v4 (mudança INCOMPATÍVEL): acompanha a remoção do campo `status` —
 * o corpo deixa de aceitar o campo que a resposta não expõe mais.
 * skipNullProperties: false — campo ausente é permitido, mas null explícito
 * é rejeitado (null violaria o tipo declarado no contrato).
 */
export class UpdateOrderDto extends PartialType(CreateOrderDto, {
  skipNullProperties: false,
}) {}
