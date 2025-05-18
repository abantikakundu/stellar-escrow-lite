#![no_std]
use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, token, Address, Env,
};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum EscrowError {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    Unauthorized = 3,
    InvalidState = 4,
    DeadlineNotPassed = 5,
    InvalidMilestone = 6,
    ZeroAmount = 7,
    InvalidDisputeResolution = 8,
}

#[contracttype]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum EscrowState {
    Created = 0,
    Funded = 1,
    Released = 2,
    Refunded = 3,
    Disputed = 4,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct EscrowView {
    pub buyer: Address,
    pub seller: Address,
    pub arbiter: Address,
    pub token: Address,
    pub total_amount: i128,
    pub deadline: u64,
    pub state: EscrowState,
    pub total_milestones: u32,
    pub completed_milestones: u32,
}

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Buyer,
    Seller,
    Arbiter,
    Token,
    TotalAmount,
    Deadline,
    State,
    TotalMilestones,
    CompletedMilestones,
}

#[contract]
pub struct EscrowContract;

#[contractimpl]
impl EscrowContract {
    /// Initializes a new milestone-based escrow between buyer, seller, and neutral arbiter
    pub fn initialize(
        env: Env,
        buyer: Address,
        seller: Address,
        arbiter: Address,
        token: Address,
        amount: i128,
        deadline: u64,
        total_milestones: u32,
    ) -> Result<(), EscrowError> {
        if env.storage().instance().has(&DataKey::Buyer) {
            return Err(EscrowError::AlreadyInitialized);
        }
        if amount <= 0 {
            return Err(EscrowError::ZeroAmount);
        }
        if total_milestones == 0 {
            return Err(EscrowError::InvalidMilestone);
        }

        env.storage().instance().set(&DataKey::Buyer, &buyer);
        env.storage().instance().set(&DataKey::Seller, &seller);
        env.storage().instance().set(&DataKey::Arbiter, &arbiter);
        env.storage().instance().set(&DataKey::Token, &token);
        env.storage().instance().set(&DataKey::TotalAmount, &amount);
        env.storage().instance().set(&DataKey::Deadline, &deadline);
        env.storage().instance().set(&DataKey::State, &EscrowState::Created);
        env.storage().instance().set(&DataKey::TotalMilestones, &total_milestones);
        env.storage().instance().set(&DataKey::CompletedMilestones, &0u32);

        Ok(())
    }

    /// Buyer deposits total agreed amount into the escrow contract
    pub fn deposit(env: Env) -> Result<(), EscrowError> {
        let buyer: Address = env.storage().instance().get(&DataKey::Buyer).ok_or(EscrowError::NotInitialized)?;
        buyer.require_auth();

        let state: EscrowState = env.storage().instance().get(&DataKey::State).unwrap_or(EscrowState::Created);
        if state != EscrowState::Created {
            return Err(EscrowError::InvalidState);
        }

        let token_addr: Address = env.storage().instance().get(&DataKey::Token).ok_or(EscrowError::NotInitialized)?;
        let amount: i128 = env.storage().instance().get(&DataKey::TotalAmount).unwrap_or(0);

        let client = token::Client::new(&env, &token_addr);
        client.transfer(&buyer, &env.current_contract_address(), &amount);

        env.storage().instance().set(&DataKey::State, &EscrowState::Funded);
        Ok(())
    }

    /// Seller records milestone progress
    pub fn complete_milestone(env: Env) -> Result<u32, EscrowError> {
        let seller: Address = env.storage().instance().get(&DataKey::Seller).ok_or(EscrowError::NotInitialized)?;
        seller.require_auth();

        let state: EscrowState = env.storage().instance().get(&DataKey::State).unwrap_or(EscrowState::Created);
        if state != EscrowState::Funded {
            return Err(EscrowError::InvalidState);
        }

        let total_milestones: u32 = env.storage().instance().get(&DataKey::TotalMilestones).unwrap_or(1);
        let completed: u32 = env.storage().instance().get(&DataKey::CompletedMilestones).unwrap_or(0);

        if completed >= total_milestones {
            return Err(EscrowError::InvalidMilestone);
        }

        let new_completed = completed + 1;
        env.storage().instance().set(&DataKey::CompletedMilestones, &new_completed);
        Ok(new_completed)
    }

    /// Buyer (or Arbiter) releases the locked escrow funds to the seller
    pub fn release(env: Env, caller: Address) -> Result<(), EscrowError> {
        caller.require_auth();

        let buyer: Address = env.storage().instance().get(&DataKey::Buyer).ok_or(EscrowError::NotInitialized)?;
        let arbiter: Address = env.storage().instance().get(&DataKey::Arbiter).ok_or(EscrowError::NotInitialized)?;

        if caller != buyer && caller != arbiter {
            return Err(EscrowError::Unauthorized);
        }

        let state: EscrowState = env.storage().instance().get(&DataKey::State).unwrap_or(EscrowState::Created);
        if state != EscrowState::Funded && state != EscrowState::Disputed {
            return Err(EscrowError::InvalidState);
        }

        let seller: Address = env.storage().instance().get(&DataKey::Seller).ok_or(EscrowError::NotInitialized)?;
        let token_addr: Address = env.storage().instance().get(&DataKey::Token).ok_or(EscrowError::NotInitialized)?;
        let amount: i128 = env.storage().instance().get(&DataKey::TotalAmount).unwrap_or(0);

        env.storage().instance().set(&DataKey::State, &EscrowState::Released);

        let client = token::Client::new(&env, &token_addr);
        client.transfer(&env.current_contract_address(), &seller, &amount);

        Ok(())
    }

    /// Seller refunds buyer, or buyer requests refund after deadline expires
    pub fn refund(env: Env, caller: Address) -> Result<(), EscrowError> {
        caller.require_auth();

        let buyer: Address = env.storage().instance().get(&DataKey::Buyer).ok_or(EscrowError::NotInitialized)?;
        let seller: Address = env.storage().instance().get(&DataKey::Seller).ok_or(EscrowError::NotInitialized)?;
        let arbiter: Address = env.storage().instance().get(&DataKey::Arbiter).ok_or(EscrowError::NotInitialized)?;

        let state: EscrowState = env.storage().instance().get(&DataKey::State).unwrap_or(EscrowState::Created);
        if state != EscrowState::Funded && state != EscrowState::Disputed {
            return Err(EscrowError::InvalidState);
        }

        if caller == buyer {
            let deadline: u64 = env.storage().instance().get(&DataKey::Deadline).unwrap_or(0);
            let current_time = env.ledger().timestamp();
            if current_time < deadline {
                return Err(EscrowError::DeadlineNotPassed);
            }
        } else if caller != seller && caller != arbiter {
            return Err(EscrowError::Unauthorized);
        }

        let token_addr: Address = env.storage().instance().get(&DataKey::Token).ok_or(EscrowError::NotInitialized)?;
        let amount: i128 = env.storage().instance().get(&DataKey::TotalAmount).unwrap_or(0);

        env.storage().instance().set(&DataKey::State, &EscrowState::Refunded);

        let client = token::Client::new(&env, &token_addr);
        client.transfer(&env.current_contract_address(), &buyer, &amount);

        Ok(())
    }

    /// Either party can raise a dispute, locking funds until arbiter resolves
    pub fn raise_dispute(env: Env, caller: Address) -> Result<(), EscrowError> {
        caller.require_auth();

        let buyer: Address = env.storage().instance().get(&DataKey::Buyer).ok_or(EscrowError::NotInitialized)?;
        let seller: Address = env.storage().instance().get(&DataKey::Seller).ok_or(EscrowError::NotInitialized)?;

        if caller != buyer && caller != seller {
            return Err(EscrowError::Unauthorized);
        }

        let state: EscrowState = env.storage().instance().get(&DataKey::State).unwrap_or(EscrowState::Created);
        if state != EscrowState::Funded {
            return Err(EscrowError::InvalidState);
        }

        env.storage().instance().set(&DataKey::State, &EscrowState::Disputed);
        Ok(())
    }

    /// Neutral arbiter resolves dispute with customizable split between buyer and seller
    pub fn resolve_dispute(
        env: Env,
        seller_amount: i128,
        buyer_amount: i128,
    ) -> Result<(), EscrowError> {
        let arbiter: Address = env.storage().instance().get(&DataKey::Arbiter).ok_or(EscrowError::NotInitialized)?;
        arbiter.require_auth();

        let state: EscrowState = env.storage().instance().get(&DataKey::State).unwrap_or(EscrowState::Created);
        if state != EscrowState::Disputed {
            return Err(EscrowError::InvalidState);
        }

        let total_amount: i128 = env.storage().instance().get(&DataKey::TotalAmount).unwrap_or(0);
        if seller_amount + buyer_amount != total_amount || seller_amount < 0 || buyer_amount < 0 {
            return Err(EscrowError::InvalidDisputeResolution);
        }

        let buyer: Address = env.storage().instance().get(&DataKey::Buyer).ok_or(EscrowError::NotInitialized)?;
        let seller: Address = env.storage().instance().get(&DataKey::Seller).ok_or(EscrowError::NotInitialized)?;
        let token_addr: Address = env.storage().instance().get(&DataKey::Token).ok_or(EscrowError::NotInitialized)?;

        env.storage().instance().set(&DataKey::State, &EscrowState::Released);

        let client = token::Client::new(&env, &token_addr);
        if seller_amount > 0 {
            client.transfer(&env.current_contract_address(), &seller, &seller_amount);
        }
        if buyer_amount > 0 {
            client.transfer(&env.current_contract_address(), &buyer, &buyer_amount);
        }

        Ok(())
    }

    /// Returns full escrow status and parameters
    pub fn get_escrow_details(env: Env) -> Result<EscrowView, EscrowError> {
        Ok(EscrowView {
            buyer: env.storage().instance().get(&DataKey::Buyer).ok_or(EscrowError::NotInitialized)?,
            seller: env.storage().instance().get(&DataKey::Seller).ok_or(EscrowError::NotInitialized)?,
            arbiter: env.storage().instance().get(&DataKey::Arbiter).ok_or(EscrowError::NotInitialized)?,
            token: env.storage().instance().get(&DataKey::Token).ok_or(EscrowError::NotInitialized)?,
            total_amount: env.storage().instance().get(&DataKey::TotalAmount).unwrap_or(0),
            deadline: env.storage().instance().get(&DataKey::Deadline).unwrap_or(0),
            state: env.storage().instance().get(&DataKey::State).unwrap_or(EscrowState::Created),
            total_milestones: env.storage().instance().get(&DataKey::TotalMilestones).unwrap_or(1),
            completed_milestones: env.storage().instance().get(&DataKey::CompletedMilestones).unwrap_or(0),
        })
    }
}

#[cfg(test)]
mod test;
