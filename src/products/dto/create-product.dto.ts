import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsString, Min, ValidateIf } from 'class-validator';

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

  // v2 (mudança COMPATÍVEL): campos opcionais no corpo da requisição —
  // clientes antigos que não os enviam continuam funcionando.
  // ValidateIf em vez de IsOptional: campo ausente é permitido, mas null
  // explícito é rejeitado (null violaria o tipo declarado no contrato).
  @ApiPropertyOptional({ example: 'Teclado com switches azuis' })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 'perifericos' })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  category?: string;
}
