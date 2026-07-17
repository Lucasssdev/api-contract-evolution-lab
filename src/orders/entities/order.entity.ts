import { ApiProperty } from '@nestjs/swagger';

/** Modelo de resposta de Order — define o schema no contrato OpenAPI. */
export class Order {
  @ApiProperty({ example: 1, description: 'Identificador único do pedido' })
  id: number;

  @ApiProperty({ example: 1, description: 'Id do produto associado' })
  productId: number;

  @ApiProperty({ example: 2, description: 'Quantidade solicitada' })
  quantity: number;

  @ApiProperty({ example: 'pending', description: 'Situação atual do pedido' })
  status: string;
}
