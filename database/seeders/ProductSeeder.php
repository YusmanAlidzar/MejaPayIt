<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductPhotos;
use Illuminate\Database\Seeder;

class ProductSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $menu = [
            'Makanan' => [
                [
                    'name' => 'Nasi Goreng Spesial',
                    'price' => 25000,
                    'photos' => ['/images/defaults/nasi-goreng-spesial.jpg'],
                ],
                [
                    'name' => 'Mie Ayam Bakso',
                    'price' => 20000,
                    'photos' => ['/images/defaults/mie-ayam-bakso.jpg'],
                ],
                [
                    'name' => 'Ayam Geprek',
                    'price' => 22000,
                    'photos' => ['/images/defaults/ayam-geprek.jpg'],
                ],
            ],
            'Minuman' => [
                [
                    'name' => 'Es Teh Manis',
                    'price' => 5000,
                    'photos' => ['/images/defaults/es-teh-manis.jpg'],
                ],
                [
                    'name' => 'Es Jeruk',
                    'price' => 7000,
                    'photos' => [
                        '/images/defaults/es-jeruk.jpg',
                        '/images/defaults/es-jeruk-2.jpg',
                    ],
                ],
                [
                    'name' => 'Kopi Susu',
                    'price' => 12000,
                    'photos' => ['/images/defaults/kopi-susu.jpg'],
                ],
            ],
            'Snack' => [
                [
                    'name' => 'Kentang Goreng',
                    'price' => 15000,
                    'photos' => ['/images/defaults/kentang-goreng.jpg'],
                ],
                [
                    'name' => 'Tahu Crispy',
                    'price' => 10000,
                    'photos' => ['/images/defaults/tahu-crispy.jpg'],
                ],
            ],
            'Dessert' => [
                [
                    'name' => 'Es Krim Coklat',
                    'price' => 13000,
                    'photos' => ['/images/defaults/es-krim-coklat.jpg'],
                ],
                [
                    'name' => 'Pudding Karamel',
                    'price' => 11000,
                    'photos' => ['/images/defaults/pudding-karamel.jpg'],
                ],
            ],
        ];

        foreach ($menu as $categoryName => $products) {
            $category = Category::where('name', $categoryName)->first();

            if (! $category) {
                continue;
            }

            foreach ($products as $productData) {
                $product = Product::firstOrCreate(
                    ['name' => $productData['name']],
                    ['category_id' => $category->id, 'price' => $productData['price']],
                );

                if ($product->photos()->doesntExist()) {
                    foreach ($productData['photos'] as $index => $photoUrl) {
                        ProductPhotos::create([
                            'product_id' => $product->id,
                            'url' => $photoUrl,
                            'is_primary' => $index === 0,
                        ]);
                    }
                }
            }
        }
    }
}
