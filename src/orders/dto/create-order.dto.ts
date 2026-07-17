import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNumber, Min } from 'class-validator';

/** Corpo aceito por POST /orders — define o requestBody no contrato. */
export class CreateOrderDto {
  @ApiProperty({ example: 1, type: 'integer' })
  @IsInt()
  productId: number;

  @ApiProperty({ example: 2, minimum: 1 })
  @IsNumber()
  @Min(1)
  quantity: number;
}
