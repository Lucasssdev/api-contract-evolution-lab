import {
  Body,
  Controller,
  Get,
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
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import {
  OrderEnvelope,
  OrderListEnvelope,
} from './entities/order-envelope';

/**
 * v5 (mudanças INCOMPATÍVEIS):
 * - todas as respostas de Order envelopadas em { data: ... };
 * - operação DELETE /orders/:id REMOVIDA do contrato (o método remove()
 *   e suas anotações deixaram de existir neste controller).
 */
@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  @ApiOperation({ summary: 'Lista todos os pedidos' })
  @ApiResponse({ status: 200, type: OrderListEnvelope })
  findAll(): OrderListEnvelope {
    return { data: this.ordersService.findAll() };
  }

  @Get(':id')
  @ApiParam({ name: 'id', schema: { type: 'integer', format: 'int32' } })
  @ApiOperation({ summary: 'Busca um pedido pelo id' })
  @ApiResponse({ status: 200, type: OrderEnvelope })
  @ApiResponse({ status: 400, description: 'Parâmetro id inválido' })
  @ApiResponse({ status: 404, description: 'Pedido não encontrado' })
  findOne(@Param('id', ParseIntPipe) id: number): OrderEnvelope {
    return { data: this.ordersService.findOne(id) };
  }

  @Post()
  @ApiOperation({ summary: 'Cria um pedido' })
  @ApiResponse({ status: 201, type: OrderEnvelope })
  @ApiResponse({ status: 400, description: 'Corpo da requisição inválido' })
  create(@Body() dto: CreateOrderDto): OrderEnvelope {
    return { data: this.ordersService.create(dto) };
  }

  @Post('bulk')
  @ApiOperation({ summary: 'Cria vários pedidos em uma única chamada' })
  @ApiBody({ type: CreateOrderDto, isArray: true })
  @ApiResponse({ status: 201, type: OrderListEnvelope })
  @ApiResponse({ status: 400, description: 'Corpo da requisição inválido' })
  createBulk(
    @Body(new ParseArrayPipe({ items: CreateOrderDto }))
    dtos: CreateOrderDto[],
  ): OrderListEnvelope {
    return { data: this.ordersService.createBulk(dtos) };
  }

  @Put(':id')
  @ApiParam({ name: 'id', schema: { type: 'integer', format: 'int32' } })
  @ApiOperation({ summary: 'Atualiza um pedido' })
  @ApiResponse({ status: 200, type: OrderEnvelope })
  @ApiResponse({ status: 400, description: 'Corpo da requisição inválido' })
  @ApiResponse({ status: 404, description: 'Pedido não encontrado' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOrderDto,
  ): OrderEnvelope {
    return { data: this.ordersService.update(id, dto) };
  }
}
