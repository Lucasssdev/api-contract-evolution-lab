import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, Min } from 'class-validator';

/** Corpo aceito por POST /products — define o requestBody no contrato. */
export class CreateProductDto {
  @ApiProperty({ example: 'Teclado mecânico' })
  @IsString()
  name: string;

  @ApiProperty({ example: 199.9, minimum: 0 })
  @IsNumber()
  @Min(0)
  price: number;

  @ApiProperty({ example: 25, minimum: 0 })
  @IsNumber()
  @Min(0)
  stock: number;
}
