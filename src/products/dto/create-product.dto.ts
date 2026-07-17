import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsString, Min, ValidateIf } from 'class-validator';

/** Corpo aceito por POST /products — define o requestBody no contrato. */
export class CreateProductDto {
  @ApiProperty({ example: 'Teclado mecânico' })
  @IsString()
  name: string;

  // v3 (mudança INCOMPATÍVEL): campo renomeado — era `price` até a v2.
  // Clientes antigos que enviam `price` têm o campo descartado (whitelist)
  // e falham por ausência de `unitPrice`.
  @ApiProperty({ example: 199.9, minimum: 0 })
  @IsNumber()
  @Min(0)
  unitPrice: number;

  // v3 (mudança INCOMPATÍVEL): tipo alterado — era number até a v2.
  // Clientes antigos que enviam stock numérico recebem 400.
  @ApiProperty({ example: '25' })
  @IsString()
  stock: string;

  // ValidateIf em vez de IsOptional: campo ausente é permitido, mas null
  // explícito é rejeitado (null violaria o tipo declarado no contrato).
  @ApiPropertyOptional({ example: 'Teclado com switches azuis' })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  description?: string;

  // v4 (mudança INCOMPATÍVEL): category passa a ser OBRIGATÓRIO no POST.
  // Era opcional desde a v2; clientes que não o enviam passam a receber 400.
  @ApiProperty({ example: 'perifericos' })
  @IsString()
  category: string;
}
