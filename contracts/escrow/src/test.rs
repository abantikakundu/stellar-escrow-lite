#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::StellarAssetClient,
    Address, Env,
};

fn create_token_contract<'a>(e: &Env, admin: &Address) -> (token::Client<'a>, StellarAssetClient<'a>) {
    let token_addr = e.register_stellar_asset_contract_v2(admin.clone()).address();
    (
        token::Client::new(e, &token_addr),
        StellarAssetClient::new(e, &token_addr),
    )
}

#[test]
fn test_escrow_deposit_and_release() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let buyer = Address::generate(&env);
    let seller = Address::generate(&env);
    let arbiter = Address::generate(&env);

    let (token_client, token_admin) = create_token_contract(&env, &admin);
    token_admin.mint(&buyer, &500_0000000);

    let contract_id = env.register(EscrowContract, ());
    let client = EscrowContractClient::new(&env, &contract_id);

    // Initialize escrow: 200 tokens, 3 milestones, deadline in 1000s
    client.initialize(&buyer, &seller, &arbiter, &token_client.address, &200_0000000, &1000, &3);

    let details = client.get_escrow_details();
    assert_eq!(details.state, EscrowState::Created);
    assert_eq!(details.completed_milestones, 0);

    // Buyer deposits
    client.deposit();
    assert_eq!(client.get_escrow_details().state, EscrowState::Funded);
    assert_eq!(token_client.balance(&contract_id), 200_0000000);

    // Seller completes milestones
    client.complete_milestone();
    client.complete_milestone();
    client.complete_milestone();
    assert_eq!(client.get_escrow_details().completed_milestones, 3);

    // Buyer releases payment
    client.release(&buyer);
    assert_eq!(client.get_escrow_details().state, EscrowState::Released);
    assert_eq!(token_client.balance(&seller), 200_0000000);
}

#[test]
fn test_escrow_refund_after_deadline() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let buyer = Address::generate(&env);
    let seller = Address::generate(&env);
    let arbiter = Address::generate(&env);

    let (token_client, token_admin) = create_token_contract(&env, &admin);
    token_admin.mint(&buyer, &300_0000000);

    let contract_id = env.register(EscrowContract, ());
    let client = EscrowContractClient::new(&env, &contract_id);

    client.initialize(&buyer, &seller, &arbiter, &token_client.address, &300_0000000, &500, &1);
    client.deposit();

    // Try buyer refund before deadline -> should fail
    let err = client.try_refund(&buyer);
    assert!(err.is_err());

    // Advance time past deadline (501s)
    env.ledger().set_timestamp(501);

    // Buyer refund succeeds after deadline
    client.refund(&buyer);
    assert_eq!(client.get_escrow_details().state, EscrowState::Refunded);
    assert_eq!(token_client.balance(&buyer), 300_0000000);
}

#[test]
fn test_dispute_and_arbiter_resolution() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let buyer = Address::generate(&env);
    let seller = Address::generate(&env);
    let arbiter = Address::generate(&env);

    let (token_client, token_admin) = create_token_contract(&env, &admin);
    token_admin.mint(&buyer, &100_0000000);

    let contract_id = env.register(EscrowContract, ());
    let client = EscrowContractClient::new(&env, &contract_id);

    client.initialize(&buyer, &seller, &arbiter, &token_client.address, &100_0000000, &1000, &2);
    client.deposit();

    // Buyer raises dispute
    client.raise_dispute(&buyer);
    assert_eq!(client.get_escrow_details().state, EscrowState::Disputed);

    // Arbiter resolves dispute: 60 tokens to seller (work done), 40 tokens refund to buyer
    client.resolve_dispute(&60_0000000, &40_0000000);

    assert_eq!(client.get_escrow_details().state, EscrowState::Released);
    assert_eq!(token_client.balance(&seller), 60_0000000);
    assert_eq!(token_client.balance(&buyer), 40_0000000);
}
