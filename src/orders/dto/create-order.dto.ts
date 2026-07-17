import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNumber, Max, Min } from 'class-validator';

/** Corpo aceito por POST /orders — define o requestBody no contrato. */
export class CreateOrderDto {
  // Faixa int32 coerente com o parâmetro de caminho /products/{id}:
  // sem o limite, um productId gigante criado aqui vira um id inválido
  // quando reutilizado em rotas que esperam int32.
  @ApiProperty({ example: 1, type: 'integer', format: 'int32', minimum: 1 })
  @IsInt()
  @Min(1)
  @Max(2147483647)
  productId: number;

  @ApiProperty({ example: 2, minimum: 1 })
  @IsNumber()
  @Min(1)
  quantity: number;
}
