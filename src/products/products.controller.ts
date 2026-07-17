import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { Product } from './entities/product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { OrdersService } from '../orders/orders.service';
import { OrderListEnvelope } from '../orders/entities/order-envelope';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(
    private readonly productsService: ProductsService,
    private readonly ordersService: OrdersService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Lista todos os produtos' })
  // v2 (mudança COMPATÍVEL): parâmetro de consulta opcional.
  @ApiQuery({ name: 'category', required: false, type: 'string' })
  @ApiResponse({ status: 200, type: Product, isArray: true })
  findAll(@Query('category') category?: string): Product[] {
    return this.productsService.findAll(category);
  }

  // v2 (mudança COMPATÍVEL): novo endpoint — só adiciona superfície ao contrato.
  @Get(':id/orders')
  @ApiParam({ name: 'id', schema: { type: 'integer', format: 'int32' } })
  @ApiOperation({ summary: 'Lista os pedidos de um produto' })
  // v5 (mudança INCOMPATÍVEL): resposta de Order envelopada em { data }.
  @ApiResponse({ status: 200, type: OrderListEnvelope })
  @ApiResponse({ status: 400, description: 'Parâmetro id inválido' })
  @ApiResponse({ status: 404, description: 'Produto não encontrado' })
  findOrders(@Param('id', ParseIntPipe) id: number): OrderListEnvelope {
    this.productsService.findOne(id);
    return { data: this.ordersService.findByProduct(id) };
  }

  @Get(':id')
  @ApiParam({ name: 'id', schema: { type: 'integer', format: 'int32' } })
  @ApiResponse({ status: 400, description: 'Parâmetro id inválido' })
  @ApiOperation({ summary: 'Busca um produto pelo id' })
  @ApiResponse({ status: 200, type: Product })
  @ApiResponse({ status: 404, description: 'Produto não encontrado' })
  findOne(@Param('id', ParseIntPipe) id: number): Product {
    return this.productsService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Cria um produto' })
  @ApiResponse({ status: 201, type: Product })
  @ApiResponse({ status: 400, description: 'Corpo da requisição inválido' })
  create(@Body() dto: CreateProductDto): Product {
    return this.productsService.create(dto);
  }

  @Put(':id')
  @ApiParam({ name: 'id', schema: { type: 'integer', format: 'int32' } })
  @ApiOperation({ summary: 'Atualiza um produto' })
  @ApiResponse({ status: 200, type: Product })
  @ApiResponse({ status: 400, description: 'Corpo da requisição inválido' })
  @ApiResponse({ status: 404, description: 'Produto não encontrado' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductDto,
  ): Product {
    return this.productsService.update(id, dto);
  }

  @Delete(':id')
  @ApiParam({ name: 'id', schema: { type: 'integer', format: 'int32' } })
  @ApiResponse({ status: 400, description: 'Parâmetro id inválido' })
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove um produto' })
  @ApiResponse({ status: 204, description: 'Produto removido' })
  @ApiResponse({ status: 404, description: 'Produto não encontrado' })
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.productsService.remove(id);
  }
}
