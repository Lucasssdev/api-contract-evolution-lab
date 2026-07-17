import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { CreateOrderDto } from './create-order.dto';

/** Corpo aceito por PUT /orders/:id — também permite atualizar o status. */
export class UpdateOrderDto extends PartialType(CreateOrderDto) {
  @ApiProperty({ example: 'shipped', required: false })
  @IsOptional()
  @IsString()
  status?: string;
}
