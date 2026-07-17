import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseArrayPipe,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { Order } from './entities/order.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';

@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  @ApiOperation({ summary: 'Lista todos os pedidos' })
  @ApiResponse({ status: 200, type: Order, isArray: true })
  findAll(): Order[] {
    return this.ordersService.findAll();
  }

  @Get(':id')
  @ApiParam({ name: 'id', schema: { type: 'integer', format: 'int32' } })
  @ApiResponse({ status: 400, description: 'Parâmetro id inválido' })
  @ApiOperation({ summary: 'Busca um pedido pelo id' })
  @ApiResponse({ status: 200, type: Order })
  @ApiResponse({ status: 404, description: 'Pedido não encontrado' })
  findOne(@Param('id', ParseIntPipe) id: number): Order {
    return this.ordersService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Cria um pedido' })
  @ApiResponse({ status: 201, type: Order })
  @ApiResponse({ status: 400, description: 'Corpo da requisição inválido' })
  create(@Body() dto: CreateOrderDto): Order {
    return this.ordersService.create(dto);
  }

  // v2 (mudança COMPATÍVEL): novo endpoint de criação em lote.
  @Post('bulk')
  @ApiOperation({ summary: 'Cria vários pedidos em uma única chamada' })
  @ApiBody({ type: CreateOrderDto, isArray: true })
  @ApiResponse({ status: 201, type: Order, isArray: true })
  @ApiResponse({ status: 400, description: 'Corpo da requisição inválido' })
  createBulk(
    @Body(new ParseArrayPipe({ items: CreateOrderDto }))
    dtos: CreateOrderDto[],
  ): Order[] {
    return this.ordersService.createBulk(dtos);
  }

  @Put(':id')
  @ApiParam({ name: 'id', schema: { type: 'integer', format: 'int32' } })
  @ApiOperation({ summary: 'Atualiza um pedido' })
  @ApiResponse({ status: 200, type: Order })
  @ApiResponse({ status: 400, description: 'Corpo da requisição inválido' })
  @ApiResponse({ status: 404, description: 'Pedido não encontrado' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOrderDto,
  ): Order {
    return this.ordersService.update(id, dto);
  }

  @Delete(':id')
  @ApiParam({ name: 'id', schema: { type: 'integer', format: 'int32' } })
  @ApiResponse({ status: 400, description: 'Parâmetro id inválido' })
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove um pedido' })
  @ApiResponse({ status: 204, description: 'Pedido removido' })
  @ApiResponse({ status: 404, description: 'Pedido não encontrado' })
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.ordersService.remove(id);
  }
}
