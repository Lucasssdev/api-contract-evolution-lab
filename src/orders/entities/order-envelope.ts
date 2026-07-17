import { ApiProperty } from '@nestjs/swagger';
import { Order } from './order.entity';

/**
 * v5 (mudança INCOMPATÍVEL): as respostas de Order passam a ser
 * envelopadas em { data: ... }. O recurso em si não muda, mas o
 * caminho de acesso aos campos muda — clientes que liam `body.id`
 * precisam passar a ler `body.data.id`.
 */
export class OrderEnvelope {
  @ApiProperty({ type: Order })
  data: Order;
}

export class OrderListEnvelope {
  @ApiProperty({ type: Order, isArray: true })
  data: Order[];
}
