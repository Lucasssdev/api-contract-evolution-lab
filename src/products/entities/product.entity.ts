import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Modelo de resposta de Product — define o schema no contrato OpenAPI. */
export class Product {
  @ApiProperty({ example: 1, description: 'Identificador único do produto' })
  id: number;

  @ApiProperty({ example: 'Teclado mecânico', description: 'Nome do produto' })
  name: string;

  @ApiProperty({ example: 199.9, description: 'Preço unitário do produto' })
  price: number;

  @ApiProperty({ example: 25, description: 'Quantidade em estoque' })
  stock: number;

  // v2 (mudança COMPATÍVEL): campos opcionais adicionados à resposta.
  @ApiPropertyOptional({
    example: 'Teclado com switches azuis',
    description: 'Descrição livre do produto',
  })
  description?: string;

  @ApiPropertyOptional({
    example: 'perifericos',
    description: 'Categoria do produto',
  })
  category?: string;
}
