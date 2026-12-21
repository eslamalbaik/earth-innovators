<?php

namespace Tests\Feature;

use App\Models\PaymentGatewaySetting;
use App\Services\ZiinaService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ZiinaServiceTest extends TestCase
{
    use RefreshDatabase;

    private function gateway(bool $testMode): void
    {
        PaymentGatewaySetting::create([
            'gateway_name' => 'ziina',
            'display_name' => 'Ziina',
            'display_name_ar' => 'زينة',
            'is_enabled' => true,
            'is_test_mode' => $testMode,
            'api_key' => 'Bearer  secret-key ',
            'sort_order' => 1,
        ]);
    }

    private function createIntent(): array
    {
        return app(ZiinaService::class)->createPaymentRequest([
            'amount' => 200,
            'currency' => 'AED',
            'success_url' => 'https://example.com/ok',
            'cancel_url' => 'https://example.com/cancel',
            'description' => 'Package',
        ]);
    }

    public function test_test_mode_flag_and_clean_key_are_sent_to_ziina(): void
    {
        $this->gateway(true);
        Http::fake(['*/payment_intent' => Http::response(['id' => 'pi_1', 'redirect_url' => 'https://pay'], 200)]);

        $this->assertSame('pi_1', $this->createIntent()['id']);

        Http::assertSent(fn (Request $request) => $request['test'] === true
            && $request['amount'] === 20000
            && $request['message'] === 'Package'
            && $request->header('Authorization')[0] === 'Bearer secret-key');
    }

    public function test_live_mode_sends_test_false(): void
    {
        $this->gateway(false);
        Http::fake(['*/payment_intent' => Http::response(['id' => 'pi_2'], 200)]);

        $this->createIntent();

        Http::assertSent(fn (Request $request) => $request['test'] === false);
    }

    public function test_unauthorized_response_returns_translated_error(): void
    {
        $this->gateway(true);
        Http::fake(['*/payment_intent' => Http::response(['message' => 'Unauthorized'], 401)]);

        $result = $this->createIntent();

        $this->assertTrue($result['error']);
        $this->assertSame('toastMessages.packagePaymentUnauthorized', $result['message']['key']);
    }
}
