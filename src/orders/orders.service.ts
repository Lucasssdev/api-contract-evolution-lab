import { Injectable, NotFoundException } from '@nestjs/common';
import { Order } from './entities/order.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';

@Injectable()
export class OrdersService {
  private orders: Order[] = [
    { id: 1, productId: 1, quantity: 2, status: 'pending' },
    { id: 2, productId: 3, quantity: 1, status: 'shipped' },
  ];
  private nextId = 3;

  findAll(): Order[] {
    return this.orders;
  }

  findOne(id: number): Order {
    const order = this.orders.find((o) => o.id === id);
    if (!order) {
      throw new NotFoundException(`Order ${id} not found`);
    }
    return order;
  }

  create(dto: CreateOrderDto): Order {
    const order: Order = { id: this.nextId++, ...dto, status: 'pending' };
    this.orders.push(order);
    return order;
  }

  update(id: number, dto: UpdateOrderDto): Order {
    const order = this.findOne(id);
    Object.assign(order, dto);
    return order;
  }

  remove(id: number): void {
    this.findOne(id);
    this.orders = this.orders.filter((o) => o.id !== id);
  }
}
