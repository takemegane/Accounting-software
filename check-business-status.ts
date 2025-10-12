import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL
    }
  }
})

async function main() {
  const businesses = await prisma.business.findMany({
    select: {
      id: true,
      name: true,
      status: true,
      deletedAt: true,
      deletedBy: true,
      version: true,
    }
  })
  
  console.log('All businesses in production database:')
  console.table(businesses)
  
  const archived = businesses.filter(b => b.status === 'ARCHIVED')
  console.log(`\nARCHIVED businesses: ${archived.length}`)
  if (archived.length > 0) {
    console.table(archived)
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
