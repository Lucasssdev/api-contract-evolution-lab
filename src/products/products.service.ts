import { Injectable, NotFoundException } from '@nestjs/common';
import { Product } from './entities/product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

/**
 * Armazenamento em memória: um array simples e um contador de ids.
 * O seed garante dados disponíveis para o cliente experimental consultar.
 */
@Injectable()
export class ProductsService {
  // v3 (mudança INCOMPATÍVEL): seed acompanha o novo modelo —
  // price virou unitPrice e stock agora é string.
  private products: Product[] = [
    {
      id: 1,
      name: 'Teclado mecânico',
      unitPrice: 199.9,
      stock: '25',
      category: 'perifericos',
    },
    {
      id: 2,
      name: 'Mouse sem fio',
      unitPrice: 89.5,
      stock: '40',
      category: 'perifericos',
    },
    {
      id: 3,
      name: 'Monitor 24 polegadas',
      unitPrice: 749.0,
      stock: '10',
      category: 'monitores',
    },
  ];
  private nextId = 4;

  // v2 (mudança COMPATÍVEL): filtro opcional por categoria — sem o
  // parâmetro, o comportamento anterior é preservado.
  findAll(category?: string): Product[] {
    if (category === undefined) {
      return this.products;
    }
    return this.products.filter((p) => p.category === category);
  }

  findOne(id: number): Product {
    const product = this.products.find((p) => p.id === id);
    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }
    return product;
  }

  create(dto: CreateProductDto): Product {
    const product: Product = { id: this.nextId++, ...dto };
    this.products.push(product);
    return product;
  }

  update(id: number, dto: UpdateProductDto): Product {
    const product = this.findOne(id);
    // Copia apenas chaves definidas: Object.assign puro copiaria chaves
    // undefined do DTO e removeria campos do recurso na serialização.
    Object.assign(
      product,
      Object.fromEntries(
        Object.entries(dto).filter(([, value]) => value !== undefined),
      ),
    );
    return product;
  }

  remove(id: number): void {
    this.findOne(id);
    this.products = this.products.filter((p) => p.id !== id);
  }
}
