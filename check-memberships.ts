import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL
    }
  }
})

async function main() {
  // すべてのユーザーを取得
  const users = await prisma.userProfile.findMany({
    select: {
      id: true,
      clerkUserId: true,
      activeBusinessId: true,
    }
  })
  
  console.log('All users:')
  console.table(users)
  
  // すべてのBusinessMembershipを取得
  const memberships = await prisma.businessMembership.findMany({
    include: {
      business: {
        select: {
          id: true,
          name: true,
          status: true,
        }
      },
      user: {
        select: {
          clerkUserId: true,
        }
      }
    }
  })
  
  console.log('\nAll business memberships:')
  console.table(memberships.map(m => ({
    userId: m.userId,
    clerkUserId: m.user.clerkUserId,
    businessId: m.businessId,
    businessName: m.business.name,
    businessStatus: m.business.status,
    role: m.role,
  })))
  
  // 削除済み事業のメンバーシップ
  const archivedMemberships = memberships.filter(m => m.business.status === 'ARCHIVED')
  console.log(`\nMemberships for ARCHIVED businesses: ${archivedMemberships.length}`)
  if (archivedMemberships.length > 0) {
    console.table(archivedMemberships.map(m => ({
      userId: m.userId,
      clerkUserId: m.user.clerkUserId,
      businessName: m.business.name,
      role: m.role,
    })))
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
